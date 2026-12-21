/**
 * Realistic device mockups around real project screenshots.
 * Each screen keeps the screenshot's true aspect ratio (no stretching); a device
 * whose glass has a different ratio shows the top of the screenshot, like a real
 * scrolled page. Images are served as AVIF/WebP from scripts/build-project-assets.mjs.
 */

/** <picture> for a project shot. `sizes` should describe the rendered width. */
export function Screen({ shot, alt, sizes = "(min-width: 1024px) 50vw, 100vw", priority = false, className = "" }) {
  return (
    <picture>
      <source type="image/avif" srcSet={shot.avif} sizes={sizes} />
      <source type="image/webp" srcSet={shot.webp} sizes={sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element -- art-directed <picture> with pre-built AVIF/WebP */}
      <img
        src={shot.src}
        alt={alt}
        width={shot.width}
        height={shot.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={`block h-auto w-full ${className}`}
      />
    </picture>
  );
}

/** Laptop: aluminium lid with bezel and camera, hinge and base with thumb notch. */
export function Laptop({ shot, alt, sizes, priority, className = "", glass = "16/10" }) {
  return (
    <figure className={`device-laptop ${className}`}>
      <div className="device-lid">
        <span aria-hidden="true" className="device-camera" />
        <div className="device-glass" style={{ aspectRatio: glass }}>
          <Screen shot={shot} alt={alt} sizes={sizes} priority={priority} />
          <span aria-hidden="true" className="device-glare" />
        </div>
      </div>
      <div aria-hidden="true" className="device-base"><span /></div>
    </figure>
  );
}

/** Desktop monitor on a stand, for wide dashboards. */
export function Monitor({ shot, alt, sizes, priority, className = "", glass }) {
  return (
    <figure className={`device-monitor ${className}`}>
      <div className="device-display">
        <div className="device-glass" style={{ aspectRatio: glass ?? `${shot.width}/${shot.height}` }}>
          <Screen shot={shot} alt={alt} sizes={sizes} priority={priority} />
          <span aria-hidden="true" className="device-glare" />
        </div>
      </div>
      <div aria-hidden="true" className="device-stand"><span /><span /></div>
    </figure>
  );
}

/** Phone with rounded titanium frame and dynamic-island cut-out. */
export function Phone({ shot, alt, sizes = "240px", priority, className = "" }) {
  if (shot.framed) {
    // Screenshot already composited into a real iPhone frame.
    const f = shot.framed;
    return (
      <figure className={`m-0 drop-shadow-2xl ${className}`}>
        <picture>
          <source type="image/avif" srcSet={f.avif} />
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-built AVIF/WebP composite */}
          <img src={f.webp} alt={alt} width={f.width} height={f.height} sizes={sizes} loading={priority ? "eager" : "lazy"} decoding="async" className="block h-auto w-full" />
        </picture>
      </figure>
    );
  }
  return (
    <figure className={`device-phone ${className}`}>
      <div className="device-glass" style={{ aspectRatio: "390/844" }}>
        <Screen shot={shot} alt={alt} sizes={sizes} priority={priority} />
        <span aria-hidden="true" className="device-island" />
        <span aria-hidden="true" className="device-glare" />
      </div>
    </figure>
  );
}

/** Browser window for marketing sites captured as a single viewport. */
export function Browser({ shot, alt, sizes, priority, url, className = "", glass }) {
  return (
    <figure className={`device-browser ${className}`}>
      <div aria-hidden="true" className="device-chrome">
        <span className="flex gap-1.5"><i /><i /><i /></span>
        {url && <span className="device-url">{url.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>}
      </div>
      <div className="device-glass" style={{ aspectRatio: glass ?? `${shot.width}/${shot.height}` }}>
        <Screen shot={shot} alt={alt} sizes={sizes} priority={priority} />
      </div>
    </figure>
  );
}

/** Picks a device for a shot: phone shots in a phone, wide app screens in a monitor, sites in a browser. */
export function DeviceFor({ shot, alt, url, sizes, priority, className, prefer }) {
  if (shot.device === "phone") return <Phone shot={shot} alt={alt} priority={priority} className={className} />;
  const kind = prefer ?? (shot.width / shot.height > 1.5 ? "monitor" : url ? "browser" : "laptop");
  if (kind === "monitor") return <Monitor shot={shot} alt={alt} sizes={sizes} priority={priority} className={className} />;
  if (kind === "laptop") return <Laptop shot={shot} alt={alt} sizes={sizes} priority={priority} className={className} />;
  return <Browser shot={shot} alt={alt} url={url} sizes={sizes} priority={priority} className={className} />;
}
