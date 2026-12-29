// Original transparent illustrations. Coordinates match the SVG viewBox.
export type Point = { x: number; y: number };
export type Garment = { id: string; src: string; category: string; shoulders: [Point, Point]; hips: [Point, Point] };
export const GARMENTS: Garment[] = [
  {
    "id": "demo-2",
    "src": "/try-on/demo-2.svg",
    "category": "tee",
    "shoulders": [
      {
        "x": 155,
        "y": 100
      },
      {
        "x": 365,
        "y": 100
      }
    ],
    "hips": [
      {
        "x": 165,
        "y": 370
      },
      {
        "x": 355,
        "y": 370
      }
    ]
  },
  {
    "id": "demo-6",
    "src": "/try-on/demo-6.svg",
    "category": "shirt",
    "shoulders": [
      {
        "x": 155,
        "y": 100
      },
      {
        "x": 365,
        "y": 100
      }
    ],
    "hips": [
      {
        "x": 165,
        "y": 370
      },
      {
        "x": 355,
        "y": 370
      }
    ]
  },
  {
    "id": "demo-14",
    "src": "/try-on/demo-14.svg",
    "category": "jacket",
    "shoulders": [
      {
        "x": 155,
        "y": 100
      },
      {
        "x": 365,
        "y": 100
      }
    ],
    "hips": [
      {
        "x": 165,
        "y": 370
      },
      {
        "x": 355,
        "y": 370
      }
    ]
  },
  {
    "id": "demo-15",
    "src": "/try-on/demo-15.svg",
    "category": "sweatshirt",
    "shoulders": [
      {
        "x": 155,
        "y": 100
      },
      {
        "x": 365,
        "y": 100
      }
    ],
    "hips": [
      {
        "x": 165,
        "y": 370
      },
      {
        "x": 355,
        "y": 370
      }
    ]
  },
  {
    "id": "demo-31",
    "src": "/try-on/demo-31.svg",
    "category": "kurta",
    "shoulders": [
      {
        "x": 155,
        "y": 100
      },
      {
        "x": 365,
        "y": 100
      }
    ],
    "hips": [
      {
        "x": 165,
        "y": 370
      },
      {
        "x": 355,
        "y": 370
      }
    ]
  },
  {
    "id": "demo-34",
    "src": "/try-on/demo-34.svg",
    "category": "kurta",
    "shoulders": [
      {
        "x": 155,
        "y": 100
      },
      {
        "x": 365,
        "y": 100
      }
    ],
    "hips": [
      {
        "x": 165,
        "y": 370
      },
      {
        "x": 355,
        "y": 370
      }
    ]
  }
];
export const garmentFor = (id: string) => GARMENTS.find((garment) => garment.id === id);
