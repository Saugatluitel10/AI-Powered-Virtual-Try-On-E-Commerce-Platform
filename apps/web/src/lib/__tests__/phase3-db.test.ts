import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { NextRequest } from "next/server";

test("Phase 3 local database migrations, authentication and isolation", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "prashna-test-"));
  process.env.PRASHNA_DATA_DIR = directory;
  const run = (args: string[]) => {
    const result = spawnSync(process.execPath, args, {
      cwd: process.cwd(),
      env: process.env,
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr + result.stdout);
  };
  run(["node_modules/prisma/build/index.js", "migrate", "deploy"]);
  run(["node_modules/prisma/build/index.js", "migrate", "deploy"]);
  run(["--import", "tsx", "prisma/seed.ts"]);
  run(["--import", "tsx", "prisma/seed.ts"]);
  const { db, createDatabase } = await import("../server/db");
  const login = await import("../../app/api/auth/login/route");
  const register = await import("../../app/api/auth/register/route");
  const logout = await import("../../app/api/auth/logout/route");
  const session = await import("../../app/api/auth/session/route");
  const products = await import("../../app/api/products/route");
  const cart = await import("../../app/api/cart/route");
  const orders = await import("../../app/api/orders/route");
  const profile = await import("../../app/api/profile/route");
  const measurements = await import("../../app/api/profile/measurements/route");
  const password = await import("../../app/api/profile/password/route");
  const avatar = await import("../../app/api/profile/avatar/route");
  const admin = await import("../../app/api/admin/summary/route");
  const previews = await import("../../app/api/try-on/route");
  type Handler = (request: NextRequest) => Promise<Response>;
  const call = async (
    fn: Handler,
    path: string,
    method = "GET",
    cookie = "",
    data?: unknown,
    origin = "http://localhost:3000",
    account = "",
  ) => {
    const res = await fn(
      new NextRequest("http://localhost:3000/api/" + path, {
        method,
        headers: {
          cookie,
          origin,
          "x-prashna-account": account,
          ...(data === undefined ? {} : { "content-type": "application/json" }),
        },
        ...(data === undefined ? {} : { body: JSON.stringify(data) }),
      }),
    );
    return {
      res,
      data: await res.json(),
      cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "",
    };
  };
  const log = (email: string, pass: string) =>
    call(login.POST, "auth/login", "POST", "", { email, password: pass });
  let a = "",
    b = "",
    administrator = "",
    orderId = "";
  try {
    await t.test(
      "fresh migration and idempotent seed preserve catalogue and demo roles",
      async () => {
        assert.equal(await db.product.count(), 34);
        assert.equal(await db.user.count(), 2);
        assert.ok((await db.inventory.count()) > 34);
        const response = await call(products.GET, "products");
        assert.equal(response.data.products.length, 34);
        assert.equal(response.data.products[0].id, "demo-1");
        assert.ok(response.data.products[0].sizeChart.length > 0);
        assert.equal(
          response.data.products.find((p: { id: string }) => p.id === "demo-33").sizeChart.length,
          0,
        );
      },
    );
    await t.test("server registration normalizes address and prevents role injection", async () => {
      const attempt = await call(register.POST, "auth/register", "POST", "", {
        email: "intruder@example.test",
        name: "Intruder",
        password: "TestPass123",
        role: "ADMIN",
      });
      assert.equal(attempt.res.status, 400);
      const one = await call(register.POST, "auth/register", "POST", "", {
        email: " FIRST@EXAMPLE.TEST ",
        name: "First Shopper",
        password: "TestPass123",
      });
      assert.equal(one.res.status, 201);
      a = one.cookie;
      assert.equal(one.data.user.role, "CUSTOMER");
      assert.equal(one.data.user.email, "first@example.test");
      assert.match(one.res.headers.get("set-cookie")!, /HttpOnly/i);
      assert.match(one.res.headers.get("set-cookie")!, /SameSite=strict/i);
      const stored = await db.user.findUniqueOrThrow({ where: { email: "first@example.test" } });
      assert.match(stored.passwordHash, /^\$2[aby]\$12\$/);
      assert.ok(!JSON.stringify(one.data).includes("passwordHash"));
      const duplicate = await call(register.POST, "auth/register", "POST", "", {
        email: "first@example.test",
        name: "Other",
        password: "TestPass123",
      });
      assert.equal(duplicate.res.status, 409);
      b = (
        await call(register.POST, "auth/register", "POST", "", {
          email: "second@example.test",
          name: "Second Shopper",
          password: "TestPass123",
        })
      ).cookie;
    });
    await t.test(
      "Phase 5 body measurements are validated, account isolated, persistent and removable",
      async () => {
        const path = "profile/measurements";
        const data = { bustCm: 98, waistCm: 84, hipsCm: null };
        assert.equal((await call(measurements.GET, path)).res.status, 401);
        assert.equal(
          (await call(measurements.PUT, path, "PUT", a, { ...data, waistCm: -1 })).res.status,
          400,
        );
        assert.equal(
          (await call(measurements.PUT, path, "PUT", a, { ...data, userId: "other" })).res.status,
          400,
        );
        assert.equal(
          (await call(measurements.PUT, path, "PUT", a, data, "https://other.example")).res.status,
          403,
        );
        assert.equal((await call(measurements.PUT, path, "PUT", a, data)).res.status, 200);
        assert.deepEqual((await call(measurements.GET, path, "GET", a)).data.measurements, data);
        assert.equal((await call(measurements.GET, path, "GET", b)).data.measurements, null);
        const aId = (await call(session.GET, "auth/session", "GET", a)).data.user.id;
        assert.equal(
          (await call(measurements.GET, path, "GET", b, undefined, "http://localhost:3000", aId))
            .res.status,
          409,
        );
        const reopened = createDatabase();
        try {
          assert.equal(
            (await reopened.bodyProfile.findUnique({ where: { userId: aId } }))?.bustCm,
            98,
          );
        } finally {
          await reopened.$disconnect();
        }
        assert.equal((await call(measurements.DELETE, path, "DELETE", a)).res.status, 200);
        assert.equal((await call(measurements.GET, path, "GET", a)).data.measurements, null);
      },
    );
    await t.test(
      "reject anonymous, wrong password, expired and cross-origin requests; enforce admin role",
      async () => {
        assert.equal((await call(cart.GET, "cart")).res.status, 401);
        const simulatedNextRequest = new NextRequest("http://localhost:3000/api/auth/login", {
          method: "POST",
          headers: {
            host: "127.0.0.1:3000",
            origin: "http://127.0.0.1:3000",
            "sec-fetch-site": "same-origin",
            "content-type": "application/json",
          },
          body: JSON.stringify({ email: "demo@prashna.clo", password: "Demo@123" }),
        });
        assert.equal((await login.POST(simulatedNextRequest)).status, 200);
        assert.equal((await log("first@example.test", "wrong")).res.status, 401);
        administrator = (await log("admin@prashna.clo", "Admin@123")).cookie;
        assert.ok(administrator);
        assert.equal((await call(admin.GET, "admin/summary", "GET", a)).res.status, 403);
        assert.equal(
          (await call(admin.GET, "admin/summary", "GET", administrator)).res.status,
          200,
        );
        assert.equal(
          (
            await call(
              cart.POST,
              "cart",
              "POST",
              a,
              { action: "add", productId: "demo-1", size: "M", quantity: 1 },
              "https://other.example",
            )
          ).res.status,
          403,
        );
        const expired = await log("demo@prashna.clo", "Demo@123");
        const { createHash } = await import("node:crypto");
        await db.session.update({
          where: {
            tokenHash: createHash("sha256").update(expired.cookie.split("=")[1]).digest("hex"),
          },
          data: { expiresAt: new Date(0) },
        });
        assert.equal((await call(cart.GET, "cart", "GET", expired.cookie)).res.status, 401);
      },
    );
    await t.test(
      "stale account requests cannot read, update or sign out another account",
      async () => {
        const aId = (await call(session.GET, "auth/session", "GET", a)).data.user.id;
        for (const [fn, path, method, data] of [
          [cart.GET, "cart", "GET", undefined],
          [
            cart.POST,
            "cart",
            "POST",
            { action: "add", productId: "demo-1", size: "M", quantity: 1 },
          ],
          [profile.GET, "profile", "GET", undefined],
          [logout.POST, "auth/logout", "POST", {}],
        ] as const) {
          const result = await call(fn, path, method, b, data, undefined, aId);
          assert.equal(result.res.status, 409);
          assert.equal(result.data.code, "ACCOUNT_CHANGED");
        }
        assert.equal((await call(cart.GET, "cart", "GET", b)).data.items.length, 0);
        assert.equal(
          (await call(session.GET, "auth/session", "GET", b)).data.user.email,
          "second@example.test",
        );
        const oversized = await login.POST(
          new NextRequest("http://localhost:3000/api/auth/login", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: " ".repeat(32769),
          }),
        );
        assert.equal(oversized.status, 413);
        const largeImage = await avatar.POST(
          new NextRequest("http://localhost:3000/api/profile/avatar", {
            method: "POST",
            headers: { cookie: a },
            body: new Uint8Array(2 * 1024 * 1024 + 1),
          }),
        );
        assert.equal(largeImage.status, 413);
      },
    );
    await t.test(
      "cart ownership, quantity validation, server-authoritative prices and transactional stock",
      async () => {
        const item = { action: "add", productId: "demo-1", size: "M", quantity: 2 };
        assert.equal(
          (await call(cart.POST, "cart", "POST", a, { ...item, unitPrice: 1 })).res.status,
          400,
        );
        assert.equal(
          (await call(cart.POST, "cart", "POST", a, { ...item, size: "NONE" })).res.status,
          404,
        );
        const added = await call(cart.POST, "cart", "POST", a, item);
        assert.equal(added.data.items[0].unitPrice, 11999);
        assert.equal((await call(cart.GET, "cart", "GET", b)).data.items.length, 0);
        const variant = await db.variant.findUniqueOrThrow({
          where: { productId_size: { productId: "demo-1", size: "M" } },
          include: { inventory: true },
        });
        const before = variant.inventory!.quantity;
        const details = {
          requestId: crypto.randomUUID(),
          method: "esewa",
          quote: [{ productId: "demo-1", size: "M", quantity: 2, unitPrice: 11999 }],
          customer: {
            fullName: "Fake Shopper",
            phone: "9800000000",
            address: "Demo Street",
            city: "Kathmandu",
          },
        };
        const changed = await call(orders.POST, "orders", "POST", a, {
          ...details,
          quote: [{ ...details.quote[0], unitPrice: 1 }],
        });
        assert.equal(changed.res.status, 409);
        assert.equal(changed.data.code, "CART_CHANGED");
        assert.equal(await db.order.count(), 0);
        // A second item's stock may disappear after the cart was reviewed.
        const secondItem = await call(cart.POST, "cart", "POST", a, {
          ...item,
          productId: "demo-2",
          quantity: 1,
        });
        assert.equal(secondItem.res.status, 200);
        const secondVariant = await db.variant.findUniqueOrThrow({
          where: { productId_size: { productId: "demo-2", size: "M" } },
          include: { inventory: true },
        });
        await db.inventory.update({
          where: { variantId: secondVariant.id },
          data: { quantity: 0 },
        });
        const soldOut = await call(orders.POST, "orders", "POST", a, {
          ...details,
          quote: secondItem.data.items.map(
            ({
              productId,
              size,
              quantity,
              unitPrice,
            }: {
              productId: string;
              size: string;
              quantity: number;
              unitPrice: number;
            }) => ({ productId, size, quantity, unitPrice }),
          ),
        });
        assert.equal(soldOut.res.status, 409);
        assert.equal(await db.order.count(), 0);
        assert.equal(
          (await db.inventory.findUniqueOrThrow({ where: { variantId: variant.id } })).quantity,
          before,
        );
        assert.equal((await call(cart.GET, "cart", "GET", a)).data.items.length, 2);
        await db.inventory.update({
          where: { variantId: secondVariant.id },
          data: { quantity: secondVariant.inventory!.quantity },
        });
        await call(cart.POST, "cart", "POST", a, {
          ...item,
          productId: "demo-2",
          quantity: 1,
          action: "remove",
        });
        const result = await call(orders.POST, "orders", "POST", a, details);
        assert.equal(result.res.status, 201);
        assert.equal(result.data.order.total, 24148);
        orderId = result.data.order.id;
        const repeated = await call(orders.POST, "orders", "POST", a, details);
        assert.equal(repeated.data.order.id, orderId);
        assert.equal(
          (await db.inventory.findUniqueOrThrow({ where: { variantId: variant.id } })).quantity,
          before - 2,
        );
        assert.equal((await call(cart.GET, "cart", "GET", a)).data.items.length, 0);
        assert.equal((await call(orders.GET, "orders", "GET", b)).data.orders.length, 0);
        assert.equal((await call(orders.GET, "orders?id=" + orderId, "GET", b)).res.status, 404);
        assert.equal(
          (await call(orders.GET, "orders?id=" + orderId, "GET", administrator)).res.status,
          404,
        );
        const reopened = createDatabase();
        assert.equal(await reopened.order.count({ where: { id: orderId } }), 1);
        await reopened.$disconnect();
        // A separate Node process opens the same on-disk SQLite file.
        run([
          "--import",
          "tsx",
          "-e",
          `import("./src/lib/server/db.ts").then(async m=>{ const d=m.db??m.default.db; if(await d.order.count({where:{id:"${orderId}"}})!==1) process.exitCode=1; await d.$disconnect(); })`,
        ]);
      },
    );
    await t.test(
      "try-on history quota, bounds, metadata stripping, ownership, and privacy",
      async () => {
        const sharp = (await import("sharp")).default;
        const bytes = await sharp({
          create: { width: 400, height: 500, channels: 3, background: "red" },
        })
          .withMetadata({ orientation: 1 })
          .png()
          .toBuffer();
        const post = (cookie: string, body: Uint8Array, productId = "demo-2", account = "") =>
          previews.POST(
            new NextRequest("http://localhost:3000/api/try-on?productId=" + productId, {
              method: "POST",
              headers: { cookie, "x-prashna-account": account, "content-type": "image/png" },
              body: Uint8Array.from(body),
            }),
          );
        assert.equal((await post("", bytes)).status, 401);
        assert.equal((await post(a, bytes, "demo-33")).status, 400);
        assert.equal((await post(a, new Uint8Array(2 * 1024 * 1024 + 1))).status, 413);
        assert.equal((await post(a, bytes.subarray(0, 20))).status, 415);
        const wide = await sharp({
          create: { width: 1024, height: 30, channels: 3, background: "red" },
        })
          .png()
          .toBuffer();
        assert.equal((await post(a, wide)).status, 415);
        const tooBig = await sharp({
          create: { width: 1025, height: 500, channels: 3, background: "red" },
        })
          .png()
          .toBuffer();
        assert.equal((await post(a, tooBig)).status, 415);
        const aId = (await call(session.GET, "auth/session", "GET", a)).data.user.id;
        assert.equal((await post(b, bytes, "demo-2", aId)).status, 409);
        const created = await post(a, bytes);
        assert.equal(created.status, 201);
        const { session: saved } = await created.json();
        assert.equal((await call(previews.GET, "try-on", "GET", b)).data.sessions.length, 0);
        assert.equal((await call(previews.GET, "try-on?id=" + saved.id, "GET", b)).res.status, 404);
        assert.equal(
          (await call(previews.DELETE, "try-on?id=" + saved.id, "DELETE", administrator)).res
            .status,
          404,
        );
        const binary = await previews.GET(
          new NextRequest("http://localhost:3000/api/try-on?id=" + saved.id, {
            headers: { cookie: a, "x-prashna-account": aId },
          }),
        );
        assert.equal(binary.status, 200);
        assert.match(binary.headers.get("cache-control")!, /private, no-store/);
        const m = await sharp(Buffer.from(await binary.arrayBuffer())).metadata();
        assert.equal(m.format, "webp");
        assert.equal(m.width, 400);
        assert.equal(m.height, 500);
        assert.equal(m.exif, undefined);
        // Populate remaining quota with real, already normalized bytes. Quota and
        // deletion are exercised via the public API, not simulated client state.
        const image = (await db.tryOnSession.findUniqueOrThrow({ where: { id: saved.id } })).image!;
        await db.tryOnSession.createMany({
          data: Array.from({ length: 19 }, () => ({
            userId: aId,
            productId: "demo-2",
            status: "completed",
            image,
          })),
        });
        assert.equal((await post(a, bytes)).status, 409);
        assert.equal((await call(previews.GET, "try-on", "GET", a)).data.sessions.length, 20);
        assert.equal(
          (await call(previews.DELETE, "try-on?id=" + saved.id, "DELETE", a)).res.status,
          200,
        );
        assert.equal((await post(a, bytes)).status, 201);
        assert.equal((await call(previews.GET, "try-on?id=" + saved.id, "GET", a)).res.status, 404);
      },
    );
    await t.test(
      "profile and photo access, passwords rotate sessions, logout revokes, deletion cascades",
      async () => {
        const saved = await call(profile.PATCH, "profile", "PATCH", a, {
          name: "Edited Shopper",
          phone: "9800000000",
          address: "Demo address",
          city: "Lalitpur",
        });
        assert.equal(saved.data.user.name, "Edited Shopper");
        assert.equal(
          (await call(profile.GET, "profile", "GET", b)).data.user.name,
          "Second Shopper",
        );
        assert.equal(
          (
            await call(profile.PATCH, "profile", "PATCH", a, {
              name: "Edited Shopper",
              phone: "",
              address: "",
              city: "",
              role: "ADMIN",
            })
          ).res.status,
          400,
        );
        const sharp = (await import("sharp")).default;
        const bytes = await sharp({
          create: { width: 900, height: 600, channels: 3, background: "red" },
        })
          .withMetadata({ orientation: 1 })
          .png()
          .toBuffer();
        assert.ok((await sharp(bytes).metadata()).exif?.length);
        const malformed = await avatar.POST(
          new NextRequest("http://localhost:3000/api/profile/avatar", {
            method: "POST",
            headers: { cookie: a },
            body: Uint8Array.from(bytes.subarray(0, 25)),
          }),
        );
        assert.equal(malformed.status, 415);
        const oversizePixels = await sharp({
          create: { width: 5000, height: 5000, channels: 3, background: "red" },
        })
          .png()
          .toBuffer();
        assert.ok(oversizePixels.length < 2 * 1024 * 1024);
        assert.equal(
          (
            await avatar.POST(
              new NextRequest("http://localhost:3000/api/profile/avatar", {
                method: "POST",
                headers: { cookie: a },
                body: Uint8Array.from(oversizePixels),
              }),
            )
          ).status,
          415,
        );
        const uploaded = await avatar.POST(
          new NextRequest("http://localhost:3000/api/profile/avatar", {
            method: "POST",
            headers: { cookie: a, origin: "http://localhost:3000" },
            body: Uint8Array.from(bytes),
          }),
        );
        assert.equal(uploaded.status, 200);
        assert.equal(
          (
            await avatar.GET(
              new NextRequest("http://localhost:3000/api/profile/avatar", {
                headers: { cookie: b },
              }),
            )
          ).status,
          404,
        );
        const image = await avatar.GET(
          new NextRequest("http://localhost:3000/api/profile/avatar", { headers: { cookie: a } }),
        );
        assert.equal(image.headers.get("content-type"), "image/webp");
        const metadata = await sharp(Buffer.from(await image.arrayBuffer())).metadata();
        assert.equal(metadata.width, 512);
        assert.equal(metadata.height, 341);
        assert.equal(metadata.exif, undefined);
        assert.equal((await call(avatar.DELETE, "profile/avatar", "DELETE", a)).res.status, 200);
        assert.equal(
          (
            await avatar.GET(
              new NextRequest("http://localhost:3000/api/profile/avatar", {
                headers: { cookie: a },
              }),
            )
          ).status,
          404,
        );
        const old = (await log("first@example.test", "TestPass123")).cookie;
        const changed = await call(password.POST, "profile/password", "POST", a, {
          currentPassword: "TestPass123",
          newPassword: "NewPass123",
        });
        assert.equal(changed.res.status, 200);
        assert.equal((await call(session.GET, "auth/session", "GET", old)).data.user, null);
        a = changed.cookie;
        assert.equal((await log("first@example.test", "TestPass123")).res.status, 401);
        assert.equal((await call(logout.POST, "auth/logout", "POST", a, {})).res.status, 200);
        assert.equal((await call(cart.GET, "cart", "GET", a)).res.status, 401);
        a = (await log("first@example.test", "NewPass123")).cookie;
        assert.equal(
          (await call(profile.DELETE, "profile", "DELETE", a, { password: "NewPass123" })).res
            .status,
          200,
        );
        assert.equal(await db.order.count({ where: { id: orderId } }), 0);
        assert.equal(await db.user.count({ where: { email: "first@example.test" } }), 0);
        assert.equal(await db.tryOnSession.count(), 0);
        assert.equal((await call(session.GET, "auth/session", "GET", a)).data.user, null);
      },
    );
  } finally {
    await db.$disconnect();
    rmSync(directory, { recursive: true, force: true });
  }
});
