"use client";

import { useOwner } from "@/app/admin/Session";
import { AdminLoading } from "../Loading";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { clubs, draft, listUrl, type Club } from "../model";
import { ButtonLink } from "@/components/Button";
import Editor from "./Editor";
import { example } from "./example";

export default function Page() {
  const owner = useOwner();
  const query = useSearchParams()!;
  const empty = query.get("empty") === "1";
  const id = query.get("id");
  const [club, setClub] = useState<Club>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let current = true;
    clubs(empty, owner)
      .then((list) => {
        if (current)
          setClub(
            list.find((row) => row.id === id) ||
              (!owner && id === "brick-star"
                ? example()
                : draft(
                    id && (!owner || /^[a-f0-9-]{36}$/.test(id))
                      ? id
                      : crypto.randomUUID(),
                  )),
          );
      })
      .catch(() => setError(true));
    return () => {
      current = false;
    };
  }, [empty, id, owner]);
  if (error)
    return (
      <p>
        Не удалось загрузить кружок.{" "}
        <ButtonLink href={listUrl(empty)}>К списку</ButtonLink>
      </p>
    );
  if (!club) return <AdminLoading editor />;
  return <Editor key={club.id} initial={club} empty={empty} />;
}
