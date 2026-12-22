"use client";

import { useOwner } from "@/app/admin/Session";
import { PageLoading } from "@/components/PageStates";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ButtonLink } from "@/components/Button";
import Preview from "../editor/Preview";
import { clubs, listUrl, type Club } from "../model";

export default function SavedClub() {
  const owner = useOwner();
  const query = useSearchParams()!;
  const id = query.get("id");
  const empty = query.get("empty") === "1";
  const [club, setClub] = useState<Club | null>();
  useEffect(() => {
    let current = true;
    setClub(undefined);
    clubs(empty, owner)
      .then((list) => {
        const match = list.find((c) => c.id === id);
        if (current)
          setClub(match && match.status === "Опубликовано" ? match : null);
      })
      .catch(() => {
        if (current) setClub(null);
      });
    return () => {
      current = false;
    };
  }, [id, empty, owner]);
  if (club === undefined) return <PageLoading hint="club" />;
  return (
    <>
      <header className="cab-top">
        <ButtonLink variant="link" href={listUrl(empty)}>
          Мои кружки
        </ButtonLink>
        {club && <span className="cab-badge">{club.status}</span>}
      </header>
      {club ? (
        <Preview club={club} />
      ) : (
        <div className="cab-empty">
          <h1>Карточка недоступна</h1>
          <p>Откройте ссылку в браузере, где вы опубликовали кружок.</p>
        </div>
      )}
    </>
  );
}
