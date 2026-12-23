"use client";

// shadcn/ui Drawer (new-york-v4), styled with the project's plain CSS.
// The native dialog already places the content in the browser's top layer.
import * as React from "react";
import { Drawer as DrawerPrimitive } from "vaul";
import "./drawer.css";

export function Drawer(
  props: React.ComponentProps<typeof DrawerPrimitive.Root>,
) {
  return <DrawerPrimitive.Root data-slot="drawer" {...props} />;
}

function DrawerOverlay(
  props: React.ComponentProps<typeof DrawerPrimitive.Overlay>,
) {
  return <DrawerPrimitive.Overlay data-slot="drawer-overlay" {...props} />;
}

export function DrawerContent({
  children,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Content>) {
  return (
    <>
      <DrawerOverlay />
      <DrawerPrimitive.Content data-slot="drawer-content" {...props}>
        <DrawerPrimitive.Handle preventCycle data-slot="drawer-handle" />
        {children}
      </DrawerPrimitive.Content>
    </>
  );
}

export function DrawerTitle(
  props: React.ComponentProps<typeof DrawerPrimitive.Title>,
) {
  return <DrawerPrimitive.Title data-slot="drawer-title" {...props} />;
}
