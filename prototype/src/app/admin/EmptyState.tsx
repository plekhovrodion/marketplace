import type { ReactNode } from "react";
import { media } from "./model";

type Props = {
  section: "clubs" | "requests" | "stats";
  title: string;
  description: string;
  nested?: boolean;
  children?: ReactNode;
};

export default function EmptyState({
  section,
  title,
  description,
  nested,
  children,
}: Props) {
  const Heading = nested ? "h2" : "h1";
  return (
    <div className="cab-empty" role="status">
      <img
        alt=""
        src={media(section + "-empty.svg")}
        width={120}
        height={120}
      />
      <Heading>{title}</Heading>
      <p>{description}</p>
      {children}
    </div>
  );
}
