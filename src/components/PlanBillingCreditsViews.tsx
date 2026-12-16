import React, { useState } from "react";
import { Check, CreditCard, Infinity as InfinityIcon, Zap } from "lucide-react";
import { WorkspaceTab } from "../types";
import { AccordionCard, RevealCard } from "./MotionPrimitives";
import {
  AnimatedTags,
  GlassCard,
  GlowHoverCards,
  HolographicFoil,
  NumberFlow,
  PeelableSticker,
  PriceFlow,
  RevealText,
  ScrollRevealParagraph,
  TiltCard,
  WalletCard,
} from "./ui-kit";

interface PlanViewProps {
  onNavigate: (tab: WorkspaceTab) => void;
}

export const SubscriptionView: React.FC<PlanViewProps> = ({ onNavigate }) => {
  const [selectedTier, setSelectedTier] = useState("Premium");

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#231B15] dark:text-[#FAF7F2]">
            <RevealText trigger="mount">Subscription</RevealText>
          </h2>
          <ScrollRevealParagraph
            trigger="mount"
            className="text-sm text-[#5C4D3F] dark:text-[#B8A796] mt-1"
            text="All Starter, Pro, and Premium capabilities are permanently unlocked at $0 with zero credit restrictions."
          />
        </div>
        <PeelableSticker label="$0 Forever" revealedLabel="All Pro Unlocked" />
      </div>

      <TiltCard>
        <HolographicFoil className="bg-[#FAF7F2] dark:bg-[#1B1510] border-2 border-[#8C5E3C] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#754D30] dark:text-[#E5C6A0] mb-1">
              Current Plan · Active
            </div>
            <h3 className="text-xl font-bold text-[#231B15] dark:text-[#FAF7F2]">
              Unlimited Premium Edition
            </h3>
            <p className="text-xs text-[#5C4D3F] dark:text-[#D5C6B5] mt-1">
              Unlimited Live Copilot streaming, 74-language live speech translation,
              Gemini Live duplex voice mock interviews, Docs &amp; Files Analyzer, Gemini
              Career Coach, Google Search company briefs, Resume JSON parsing &amp; ATS
              keyword scanner, and PDF exports unlocked.
            </p>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <PriceFlow amount="$0" period="/ unlimited" />
            <div className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-1">
              Unlimited Credits Active
            </div>
          </div>
        </HolographicFoil>
      </TiltCard>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold text-[#5C4D3F] dark:text-[#A89786]">
          Inspect Unlocked Tiers:
        </span>
        <AnimatedTags
          tags={["Starter", "Pro", "Premium"]}
          activeTag={selectedTier}
          onSelect={setSelectedTier}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
        {[
          {
            name: "Starter",
            was: "$0 · 50 credits/mo",
            perks: [
              "Live audio captioning (31 languages)",
              "Turn-by-Turn Mock interview rehearsal",
              "ATS resume templates & JSON parser",
            ],
          },
          {
            name: "Pro",
            was: "$20/mo · 2,000 credits/mo",
            perks: [
              "Prepared Answers + 5-Question AI Generator",
              "Google Search + URL Context Company Research",
              "Docs Analyzer (.pdf/.docx/.xlsx/.pptx) & Scorecards",
            ],
          },
          {
            name: "Premium",
            was: "$75/mo · 8,000 credits/mo",
            perks: [
              "Expert Reasoning Responder + Gemini Career Coach",
              "Gemini Live Duplex Voice Mock (5 Studio Voices) & 3D Stage",
              "74-language live translation, Alt+H Stealth Overlay & ATS Scanner",
            ],
          },
        ].map((tier) => (
          <div
            key={tier.name}
            className={`rounded-xl transition-all duration-200 ${
              selectedTier === tier.name
                ? "ring-2 ring-[#8C5E3C]/80 dark:ring-[#D6B892]/75"
                : ""
            }`}
          >
            <AccordionCard
              title={`${tier.name} — Unlocked`}
              subtitle={<span className="line-through">{tier.was}</span>}
              defaultOpen
            >
              <div className="space-y-4">
                <ul className="space-y-2 text-xs text-[#4C4034] dark:text-[#D5C6B5]">
                  {tier.perks.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 pt-1">
                  Included at $0
                </div>
              </div>
            </AccordionCard>
          </div>
        ))}
      </div>

      <div>
        <button
          type="button"
          onClick={() => onNavigate("copilot")}
          className="px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg cursor-pointer"
        >
          Launch Live Copilot
        </button>
      </div>
    </div>
  );
};

export const BillingView: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-[#231B15] dark:text-[#FAF7F2]">
          <RevealText trigger="mount">Billing</RevealText>
        </h2>
        <ScrollRevealParagraph
          trigger="mount"
          className="text-sm text-[#5C4D3F] dark:text-[#B8A796] mt-1"
          text="No credit card or payment method is required. All premium features are free."
        />
      </div>

      <TiltCard>
        <WalletCard
          title="Ivrqelo Workspace Pass"
          balance="Unlimited"
          tier="All Starter, Pro & Premium Capabilities Active ($0.00 / mo)"
        />
      </TiltCard>

      <GlassCard className="p-6 space-y-4 bg-[#FAF7F2] dark:bg-[#1B1510]">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E6DBCB] dark:border-[#2E241C]">
          <div className="flex items-center gap-3">
            <CreditCard className="w-5 h-5 text-[#8C5E3C] dark:text-[#D6B892]" />
            <div>
              <div className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                Payment Method
              </div>
              <div className="text-xs text-[#7A6A5B] dark:text-[#A89786]">
                Waived — Unlimited Community Edition ($0.00 / month)
              </div>
            </div>
          </div>
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Active · $0 Due
          </span>
        </div>

        <div className="py-6 text-center text-xs text-[#7A6A5B] dark:text-[#A89786]">
          No billing charges or invoices. Unlimited Premium is permanently unlocked at $0.
        </div>
      </GlassCard>
    </div>
  );
};

export const CreditsView: React.FC<PlanViewProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-[#231B15] dark:text-[#FAF7F2]">
          <RevealText trigger="mount">Credits</RevealText>
        </h2>
        <ScrollRevealParagraph
          trigger="mount"
          className="text-sm text-[#5C4D3F] dark:text-[#B8A796] mt-1"
          text="Credit metering is completely disabled—stream Live Copilot responses, transcribe audio, parse resumes, and practice Voice Mock Interviews without limits."
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <RevealCard delay={0.04}>
          <GlowHoverCards className="bg-[#FAF7F2] dark:bg-[#1B1510] p-5 h-full">
            <div className="text-xs text-[#7A6A5B] dark:text-[#A89786] mb-1">
              Remaining Balance
            </div>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
              <InfinityIcon className="w-6 h-6" />
              <span>Unlimited</span>
            </div>
          </GlowHoverCards>
        </RevealCard>
        <RevealCard delay={0.08}>
          <GlowHoverCards className="bg-[#FAF7F2] dark:bg-[#1B1510] p-5 h-full">
            <div className="text-xs text-[#7A6A5B] dark:text-[#A89786] mb-1">
              Cost per Live Answer
            </div>
            <div className="text-2xl font-bold text-[#231B15] dark:text-[#FAF7F2] tabular-nums">
              <NumberFlow value={0} suffix=" credits" />
            </div>
          </GlowHoverCards>
        </RevealCard>
        <RevealCard delay={0.12}>
          <GlowHoverCards className="bg-[#FAF7F2] dark:bg-[#1B1510] p-5 h-full">
            <div className="text-xs text-[#7A6A5B] dark:text-[#A89786] mb-1">
              Cost per Mock Question
            </div>
            <div className="text-2xl font-bold text-[#231B15] dark:text-[#FAF7F2] tabular-nums">
              <NumberFlow value={0} suffix=" credits" />
            </div>
          </GlowHoverCards>
        </RevealCard>
      </div>

      <GlassCard className="bg-[#FAF7F2] dark:bg-[#1B1510] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Zap className="w-5 h-5 text-[#8C5E3C] dark:text-[#D6B892] mt-0.5 shrink-0" />
          <div>
            <div className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
              No Credit Top-Ups Required
            </div>
            <p className="text-xs text-[#5C4D3F] dark:text-[#D5C6B5] mt-0.5">
              Enjoy unrestricted access to Live Copilot, 74-language live speech
              translation, Gemini Live Voice Mocks, Docs Analyzer, Gemini Career Coach,
              Resume JSON extraction, ATS Keyword Match, and Prepared Answers.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("mock")}
          className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg cursor-pointer"
        >
          Practice Mock Interview
        </button>
      </GlassCard>
    </div>
  );
};
