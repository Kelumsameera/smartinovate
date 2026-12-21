"use client";

import { useEffect } from "react";
import { track } from "@/app/lib/analytics";

/** Fires a single analytics event when a page mounts (e.g. view_service). */
export default function ViewEvent({ event, params }) {
  const key = JSON.stringify(params);
  useEffect(() => {
    track(event, JSON.parse(key));
  }, [event, key]);
  return null;
}
