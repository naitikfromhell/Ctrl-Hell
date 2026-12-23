"use client";

import { useState } from "react";
import { CtrlHellLogo } from "@/components/brand/CtrlHellLogo";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { Input } from "@/components/ui/Input";
import { Keycap } from "@/components/ui/Keycap";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Switch } from "@/components/ui/Switch";
import { Tabs } from "@/components/ui/Tabs";
import { TerminalWindow } from "@/components/ui/TerminalWindow";
import { useToast } from "@/components/ui/Toast";
import { HELL_RANKS } from "@/lib/hell-rank";

const SAMPLE_CPP = `#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  long long n;
  if (cin >> n) cout << (n * (n + 1)) / 2 << '\\n';
  return 0;
}`;

const SAMPLE_RUST = `use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    if let Some(Ok(n)) = input.split_whitespace().next().map(str::parse::<i64>) {
        println!("{}", n * (n + 1) / 2);
    }
}`;

export function DesignSystemShowcase() {
  const { pushToast } = useToast();
  const [focusMode, setFocusMode] = useState(true);
  const [selectedLang, setSelectedLang] = useState("CPP20");
  const [handleDemo, setHandleDemo] = useState("stack_slayer");

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-8 md:flex-row md:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Badge variant="crimson">DESIGN SYSTEM v1.0</Badge>
            <Badge variant="orange">OBSIDIAN + CRIMSON + ORANGE</Badge>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Ctrl+Hell Visual Architecture
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-secondary">
            Minimalist developer primitives engineered for clarity under
            competitive time pressure across light and obsidian-dark themes.
          </p>
        </div>
        <CtrlHellLogo size="lg" showTagline />
      </div>

      {/* Color Palette */}
      <section className="space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-widest text-ink-muted">
          01 // Adaptive Palette & Accents
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { name: "Canvas", token: "--bg-canvas", cls: "bg-canvas border-line-strong" },
            { name: "Surface", token: "--bg-surface", cls: "bg-surface border-line-strong" },
            { name: "Elevated", token: "--bg-elevated", cls: "bg-elevated border-line-strong" },
            { name: "Code", token: "--bg-code", cls: "bg-code border-line-strong" },
            { name: "Crimson Accent", token: "--accent-crimson", cls: "bg-crimson border-crimson text-white" },
            { name: "Electric Orange", token: "--accent-orange", cls: "bg-orange border-orange text-white" },
          ].map((swatch) => (
            <div key={swatch.name} className="rounded-lg border border-line bg-surface p-3">
              <div className={`h-14 w-full rounded border ${swatch.cls}`} />
              <p className="mt-2.5 text-xs font-semibold text-ink">{swatch.name}</p>
              <p className="font-mono text-[11px] text-ink-muted">{swatch.token}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Controls & Badges */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Buttons, Badges & Keycaps</CardTitle>
            <CardDescription>
              Mechanical keycap feedback and high-contrast semantic indicators.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="primary"
                onClick={() =>
                  pushToast({
                    variant: "success",
                    title: "Primary Action Triggered",
                    description: "Toast notifications are active and accessible.",
                  })
                }
              >
                Trigger Toast
              </Button>
              <Button variant="secondary">Secondary Orange</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
              <Button variant="primary" loading>
                Judging
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge variant="default">DEFAULT</Badge>
              <Badge variant="crimson">ACCEPTED / CORE</Badge>
              <Badge variant="orange">STREAK 14D</Badge>
              <Badge variant="success">200 OK</Badge>
              <Badge variant="warning">TLE RISK</Badge>
              <Badge variant="danger">COMPILATION ERR</Badge>
              <Badge variant="outline">CPP20</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-secondary">
              <span>Shortcuts:</span>
              <Keycap>Ctrl</Keycap> + <Keycap accent="crimson">Enter</Keycap>
              <span className="text-ink-muted">Run</span>
              <span className="mx-1 text-line-strong">|</span>
              <Keycap>Ctrl</Keycap> + <Keycap accent="orange">K</Keycap>
              <span className="text-ink-muted">Search</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Form Controls & Interactive State</CardTitle>
            <CardDescription>
              Strict keyboard focus rings and deterministic validation states.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Developer Handle"
                mono
                value={handleDemo}
                onChange={(e) => setHandleDemo(e.target.value)}
                hint="Lowercase alphanumeric + _ or -"
              />
              <Select
                label="Default Compiler"
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
              >
                <option value="CPP20">C++20 (g++ 13)</option>
                <option value="RUST">Rust (rustc)</option>
                <option value="PYTHON">Python 3.12</option>
                <option value="GO">Go 1.22</option>
              </Select>
            </div>
            <Switch
              id="focus-mode-demo"
              checked={focusMode}
              onCheckedChange={setFocusMode}
              label="Focus Mode Chrome Reduction"
              description="Collapses non-essential navigation during problem solving."
            />
            <div className="space-y-2 pt-1">
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                Async Loading Skeletons
              </p>
              <div className="grid grid-cols-3 gap-2">
                <Skeleton className="h-6" />
                <Skeleton className="h-6" />
                <Skeleton className="h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Tabs, Terminal & CodeBlock */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TerminalWindow title="judge-sandbox — preview" statusLabel="C++20 / RUST">
          <Tabs
            tabs={[
              {
                id: "cpp",
                label: "solution.cpp",
                content: (
                  <CodeBlock
                    code={SAMPLE_CPP}
                    filename="solution.cpp"
                    language="cpp"
                  />
                ),
              },
              {
                id: "rs",
                label: "main.rs",
                content: (
                  <CodeBlock
                    code={SAMPLE_RUST}
                    filename="main.rs"
                    language="rust"
                  />
                ),
              },
            ]}
          />
        </TerminalWindow>

        <Card>
          <CardHeader>
            <CardTitle>Hell Rank Progression Ladder</CardTitle>
            <CardDescription>
              8 original competitive tiers backed by PostgreSQL rank definitions.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {HELL_RANKS.map((rank) => (
              <div
                key={rank.level}
                className="flex items-center justify-between rounded-md border border-line bg-code px-3 py-2"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-line-strong bg-surface font-mono text-xs font-bold"
                    style={{ color: rank.accentColor }}
                  >
                    {rank.badgeGlyph}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      {rank.level}. {rank.name}
                    </p>
                    <p className="font-mono text-[10px] text-ink-muted">
                      {rank.minXp.toLocaleString()} XP+
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
