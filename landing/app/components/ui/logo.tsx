/** The mark of Zilfu, the same shape as the app icon. */
export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <img
      src="/apple-touch-icon.png"
      alt=""
      width={180}
      height={180}
      className={`${className} rounded-[28%]`}
    />
  );
}
