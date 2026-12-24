import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils";

const cardVariants = cva("rounded-[4px] text-ink", {
  variants: {
    variant: {
      static: "border border-border bg-surface",
      frame: "border border-border",
      plain: "",
      sunken: "border border-border bg-paper-muted",

      wine: "border border-crimson/35 bg-parchment",
      ink: "border border-ink bg-ink text-paper",
      dashed: "border border-dashed border-border-strong",
    },
  },
  defaultVariants: { variant: "static" },
});

function Card({ className, variant = "static", as: Comp = "div", ...props }) {
  return <Comp className={cn(cardVariants({ variant }), className)} {...props} />;
}

function CardHeader({ className, ...props }) {
  return <div className={cn("flex flex-col gap-1.5 p-5", className)} {...props} />;
}

function CardTitle({ className, as: Comp = "h3", ...props }) {
  return (
    <Comp
      className={cn("type-section text-[18px] text-ink", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }) {
  return <div className={cn("text-[13px] leading-relaxed text-ink-muted", className)} {...props} />;
}

function CardContent({ className, ...props }) {
  return <div className={cn("p-5 pt-0", className)} {...props} />;
}

function CardFooter({ className, ...props }) {
  return <div className={cn("flex items-center gap-3 p-5 pt-0", className)} {...props} />;
}

function Overline({ className, as: Comp = "p", ...props }) {
  return (
    <Comp
      className={cn(
        "type-meta text-[10.5px] leading-none text-ink-faint",
        className,
      )}
      {...props}
    />
  );
}

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, Overline };
