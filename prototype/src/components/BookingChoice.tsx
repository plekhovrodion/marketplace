"use client";

import type { Ref } from "react";
import { asset, bookHref } from "@/lib/base";
import { ButtonLink, CloseButton } from "./Button";

export function ApplyButton({ clubId }: { clubId: string }) {
  return (
    <div className="apply">
      <ButtonLink block className="btn-sweep" href={bookHref(clubId)}>
        Оставить заявку или задать вопрос
      </ButtonLink>
    </div>
  );
}

function ChoiceLink({ href, image, label }: { href: string; image: string; label: string }) {
  return (
    <ButtonLink variant="plain" href={href} className="choice-option">
      <span>{label}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(image)} alt="" />
    </ButtonLink>
  );
}

export function BookingChoice({ ref, clubId, trial }: {
  ref: Ref<HTMLDialogElement>;
  clubId: string;
  trial: boolean;
}) {
  return (
    <dialog ref={ref} aria-labelledby="choice-title" className="modal booking-choice"
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="choice-content">
        <div className="modal-head">
          <h2 id="choice-title" className="h3">Что вы хотите?</h2>
          <CloseButton>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/icons/choice-close.svg")} alt="" width={24} height={24} />
          </CloseButton>
        </div>
        <div className="choice-options">
          <ChoiceLink href={bookHref(clubId, "trial")} image="/ill/booking-trial.svg?v=2"
            label={trial ? "Записаться на пробное" : "Записаться на занятие"} />
          <ChoiceLink href={bookHref(clubId, "lead")} image="/ill/booking-application.svg?v=2" label="Оставить заявку" />
        </div>
      </div>
    </dialog>
  );
}
