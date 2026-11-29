import type { ReactNode } from "react";

import type { RestaurantCategory } from "../catalog/restaurantCategory";
import { ForkKnifeIcon } from "./ForkKnifeIcon";

// Drawn like ForkKnifeIcon: a 24-unit line drawing in currentColor, hidden from
// screen readers, which hear the Category's name from the text beside it.
function LineIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

// One icon per Restaurant Category (ADR 0041, amended). A Record, not a switch:
// a new Category without an icon fails the type check instead of drawing nothing.
const ICONS: Record<RestaurantCategory, ReactNode> = {
  ate_out: <ForkKnifeIcon />,
  // A cup with a straw, and pearls at the bottom.
  boba: (
    <LineIcon>
      <path d="M5 8h14M6 8l1.6 12.2a1 1 0 0 0 1 .8h6.8a1 1 0 0 0 1-.8L18 8M12 8l1.5-6h2.5" />
      <path d="M10 17h.01M12 18.5h.01M14 17h.01" />
    </LineIcon>
  ),
  // A takeaway cup: lid, then a sleeve.
  coffee: (
    <LineIcon>
      <path d="M5 7h14M6.5 7l.5-3h10l.5 3M7 7l1.5 13.1a1 1 0 0 0 1 .9h5a1 1 0 0 0 1-.9L17 7M7.7 11h8.6M8.2 15.5h7.6" />
    </LineIcon>
  ),
  // A single scoop on a cone.
  dessert: (
    <LineIcon>
      <path d="M7 11l4.1 9.4a1 1 0 0 0 1.8 0L17 11M17 7A5 5 0 0 0 7 7M17 7a2 2 0 0 1 0 4H7a2 2 0 0 1 0-4" />
    </LineIcon>
  ),
};

export function CategoryIcon({ category }: { category: RestaurantCategory }) {
  return ICONS[category];
}
