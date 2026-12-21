"use client";
import { useEffect, useRef } from "react";
export function CheckoutModal({
  children,
  onClose,
  locked,
  label,
}: {
  children: React.ReactNode;
  onClose: () => void;
  locked: boolean;
  label: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        if (!locked) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-y-auto bg-[#fffdf7] p-6 shadow-xl backdrop:bg-black/60 sm:p-8"
    >
      {children}
    </dialog>
  );
}
