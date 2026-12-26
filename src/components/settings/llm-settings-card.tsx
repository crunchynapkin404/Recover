"use client";

import { useMessages, useSay } from "@/lib/i18n/client";
import { useActionState, useState } from "react";
import {
  saveLlmSettings,
  deleteLlmSettings,
  type LlmActionResult,
} from "@/app/settings/llm-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  settings: {
    providerType: "anthropic" | "openai_compatible";
    model: string;
    modelQuick: string | null;
    modelDeep: string | null;
    defaultMode: "quick" | "deep";
    baseUrl: string | null;
    hasKey: boolean;
  } | null;
}

export function LlmSettingsCard({ settings }: Props) {
  const say = useSay();
  const t = useMessages().settings.llm;
  const [saveState, saveAction, saving] = useActionState<
    LlmActionResult | null,
    FormData
  >(saveLlmSettings, null);
  const [deleteResult, setDeleteResult] = useState<LlmActionResult | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [providerType, setProviderType] = useState<
    "anthropic" | "openai_compatible"
  >(settings?.providerType ?? "anthropic");

  const message = say(deleteResult?.message ?? saveState?.message);
  const messageOk = deleteResult?.ok ?? saveState?.ok;

  async function handleDelete() {
    setDeleting(true);
    const result = await deleteLlmSettings();
    setDeleteResult(result);
    setDeleting(false);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{t.title}</CardTitle>
          {settings && (
            <Badge variant="secondary">
              {settings.providerType === "anthropic"
                ? "Anthropic"
                : t.openAiCompatible}
            </Badge>
          )}
        </div>
        <CardDescription>
          {settings ? t.configured(settings.model) : t.intro}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={saveAction} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="providerType">{t.provider}</Label>
            <select
              id="providerType"
              name="providerType"
              value={providerType}
              onChange={(e) =>
                setProviderType(
                  e.target.value as "anthropic" | "openai_compatible"
                )
              }
              className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-caption"
            >
              <option value="anthropic">Anthropic (Claude)</option>
              <option value="openai_compatible">{t.openAiOption}</option>
            </select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="modelQuick">{t.quickModel}</Label>
            <Input
              id="modelQuick"
              name="modelQuick"
              type="text"
              defaultValue={settings?.modelQuick ?? settings?.model ?? ""}
              placeholder={
                providerType === "anthropic"
                  ? "claude-haiku-4-5"
                  : "llama3.1:8b"
              }
              required
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="modelDeep">{t.deepModel}</Label>
            <Input
              id="modelDeep"
              name="modelDeep"
              type="text"
              defaultValue={settings?.modelDeep ?? settings?.model ?? ""}
              placeholder={
                providerType === "anthropic"
                  ? "claude-opus-4-8"
                  : "llama3.1:70b"
              }
              required
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="defaultMode">{t.defaultMode}</Label>
            <select
              id="defaultMode"
              name="defaultMode"
              defaultValue={settings?.defaultMode ?? "deep"}
              className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-caption"
            >
              <option value="deep">{t.deep}</option>
              <option value="quick">{t.quick}</option>
            </select>
          </div>

          {/*
           * `id` is not `name`. This card and intervals-card.tsx both post a
           * field called apiKey, and both used to carry id="apiKey" as well —
           * on one page, so whenever intervals.icu was DISCONNECTED the
           * document held two. htmlFor resolves to the first in document
           * order, and IntervalsCard renders under Integrations while this
           * renders under AI & Coach, so this label pointed at the
           * intervals.icu input: clicking it focused a field in another
           * section, and left this input with no name from its label.
           *
           * Never photographed, because every capture fixture had
           * intervals.icu connected and so rendered only one of the two.
           * Found by settings-disconnected on its first run (2026-09-04), as
           * axe duplicate-id-aria — in the INCOMPLETE bucket, which never
           * gates, so llm-settings-card.dup-id.test.tsx is the actual guard.
           * The ids are scoped; the names the server actions read are not.
           */}
          <div className="grid gap-2">
            <Label htmlFor="llm-api-key">
              {t.apiKey}{" "}
              {providerType === "openai_compatible" && (
                <span className="text-muted-foreground text-label">
                  {t.optionalForOllama}
                </span>
              )}
            </Label>
            <Input
              id="llm-api-key"
              name="apiKey"
              type="password"
              placeholder={settings?.hasKey ? t.unchanged : "sk-ant-…"}
              autoComplete="off"
              required={providerType === "anthropic" && !settings?.hasKey}
            />
          </div>

          {providerType === "openai_compatible" && (
            <div className="grid gap-2">
              <Label htmlFor="baseUrl">{t.baseUrl}</Label>
              <Input
                id="baseUrl"
                name="baseUrl"
                type="url"
                defaultValue={settings?.baseUrl ?? ""}
                placeholder="http://localhost:11434/v1"
              />
            </div>
          )}

          <Button type="submit" disabled={saving}>
            {saving ? t.saving : t.save}
          </Button>
        </form>
      </CardContent>

      {(message || settings) && (
        <CardFooter className="flex flex-col items-start gap-2">
          {message && (
            <p
              className={`text-caption ${messageOk ? "text-success-ink" : "text-destructive"}`}
            >
              {message}
            </p>
          )}
          {settings && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              disabled={deleting}
              className="text-destructive"
            >
              {deleting ? t.removing : t.remove}
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  );
}
