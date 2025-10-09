export default function BrandLogo() {
  return (
    <div className="flex items-center gap-2 select-none">
      <div className="h-8 w-8 rounded-full bg-brand-primary" />
      <div className="leading-tight">
        <div className="font-playfair text-xl">MadHeads</div>
        <div className="text-xs tracking-wide uppercase text-brand-primary">
          Be Happy!!
        </div>
      </div>
    </div>
  );
}