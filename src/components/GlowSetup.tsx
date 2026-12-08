"use client";

import { useState } from "react";
import { CONCERNS, SKIN, STYLES, UNDERTONES, type Glow } from "@/lib/glow";
import { useStore } from "@/lib/store";
import { Btn, Chip, Option, Sheet } from "./ui";

/** Skin type, concerns, undertone, style: shared by onboarding and the edit sheet. */
export function GlowFields({ g, onChange }: { g: Glow; onChange: (x: Partial<Glow>) => void }) {
  return (
    <>
      <Group label="Jenis kulit">
        <div className="grid grid-cols-2 gap-2">
          {SKIN.map((x) => (
            <Option key={x.v} on={g.skin === x.v} onClick={() => onChange({ skin: x.v })} title={x.l} sub={x.d} />
          ))}
        </div>
      </Group>
      <Group label="Fokus perawatan (boleh lebih dari satu)">
        <div className="flex flex-wrap gap-1.5">
          {CONCERNS.map((c) => (
            <Chip key={c.v} active={g.concerns.includes(c.v)} onClick={() => onChange({ concerns: g.concerns.includes(c.v) ? g.concerns.filter((x) => x !== c.v) : [...g.concerns, c.v] })}>
              {c.l}
            </Chip>
          ))}
        </div>
      </Group>
      <Group label="Undertone kulit (lihat warna urat di pergelangan)">
        <div className="grid grid-cols-3 gap-2">
          {UNDERTONES.map((x) => (
            <Option key={x.v} center on={g.undertone === x.v} onClick={() => onChange({ undertone: x.v })} title={x.l} sub={x.d} />
          ))}
        </div>
      </Group>
      <Group label="Gaya berpakaian">
        <div className="grid grid-cols-2 gap-2">
          {STYLES.map((x) => (
            <Option key={x.v} on={g.style === x.v} onClick={() => onChange({ style: x.v })} title={x.l} sub={x.d} />
          ))}
        </div>
      </Group>
    </>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 block text-[12px] font-medium text-muted">{label}</span>
      {children}
    </div>
  );
}

/** Edit the glow profile later (also the first-time setup for accounts made before glow up existed). */
export function GlowSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { glow, update, toast } = useStore();
  const [g, setG] = useState(glow);
  return (
    <Sheet open={open} onClose={onClose} title="Profil glow up">
      <div className="flex flex-col gap-4">
        <GlowFields g={g} onChange={(x) => setG((v) => ({ ...v, ...x }))} />
        <Btn
          size="lg"
          onClick={() => {
            update(() => ({ glow: { ...g, setup: true } }));
            toast("Profil glow up disimpan");
            onClose();
          }}
        >
          Simpan
        </Btn>
      </div>
    </Sheet>
  );
}
