"use client";

import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Photo } from "@/components/Photo";
import { media } from "../model";
import type { ReactNode } from "react";

function SortablePhoto({
  id,
  src,
  index,
  disabled,
  onDelete,
}: {
  id: string;
  src: string;
  index: number;
  disabled: boolean;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });
  return (
    <div
      ref={setNodeRef}
      className="cab-sortable-photo"
      data-photo={index}
      data-sorting={isDragging}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 2 : undefined,
      }}
    >
      <Photo
        src={src}
        alt={`Дополнительное фото ${index + 1}`}
        draggable={false}
      />
      <button
        type="button"
        className="cab-drag-photo"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Переместить фото ${index + 1}`}
        disabled={disabled}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          {[8, 16].flatMap((x) =>
            [5, 12, 19].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />
            )),
          )}
        </svg>
      </button>
      <button
        type="button"
        className="cab-delete"
        aria-label={`Удалить фото ${index + 1}`}
        disabled={disabled}
        onClick={onDelete}
      >
        <img src={media("delete.svg")} width={20} height={20} alt="" />
      </button>
    </div>
  );
}

export default function SortablePhotos({
  photos,
  disabled,
  upload,
  onMove,
  onDelete,
}: {
  photos: string[];
  disabled: boolean;
  upload: ReactNode;
  onMove: (from: number, to: number) => void;
  onDelete: (index: number) => void;
}) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const occurrences = new Map<string, number>();
  const entries = photos.map((src) => {
    const occurrence = occurrences.get(src) ?? 0;
    occurrences.set(src, occurrence + 1);
    return { id: `${src}#${occurrence}`, src };
  });
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Нажмите пробел, чтобы поднять фотографию. Перемещайте стрелками, нажмите пробел для сохранения или Escape для отмены.",
        },
        announcements: {
          onDragStart: ({ active }) =>
            `Перемещение фото ${entries.findIndex((e) => e.id === active.id) + 1}`,
          onDragOver: ({ over }) =>
            over
              ? `Позиция ${entries.findIndex((e) => e.id === over.id) + 1}`
              : undefined,
          onDragEnd: ({ over }) =>
            over
              ? `Фото перемещено на позицию ${entries.findIndex((e) => e.id === over.id) + 1}`
              : "Порядок фотографий сохранён",
          onDragCancel: () => "Перемещение отменено",
        },
      }}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id)
          onMove(
            entries.findIndex((e) => e.id === active.id),
            entries.findIndex((e) => e.id === over.id),
          );
      }}
    >
      <SortableContext
        items={entries.map((e) => e.id)}
        strategy={rectSortingStrategy}
      >
        {upload}
        {entries.map((item, index) => (
          <SortablePhoto
            key={item.id}
            {...item}
            index={index}
            disabled={disabled}
            onDelete={() => onDelete(index)}
          />
        ))}
      </SortableContext>
    </DndContext>
  );
}
