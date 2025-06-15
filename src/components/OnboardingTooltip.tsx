
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

const MESSAGES = [
  "Tap a tile to plant Titan or Biloxi.",
  "Toggle irrigation in settings.",
  "Export your layout when done!",
];

export const OnboardingTooltip = ({
  onDone,
}: {
  onDone: () => void;
}) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (window.localStorage.getItem("onboardingComplete")) {
      onDone();
    }
  }, [onDone]);

  const next = () => {
    if (step < MESSAGES.length - 1) {
      setStep(step + 1);
    } else {
      window.localStorage.setItem("onboardingComplete", "true");
      onDone();
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-[200] animate-fade-in">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl p-6 max-w-[320px] text-center flex flex-col items-center gap-4 border">
        <img
          src="/lovable-uploads/1a0a229e-216f-475b-a8b7-268ef6876006.png"
          alt="Isometric Greenhouse"
          className="w-24 h-24 mx-auto mb-2 select-none pointer-events-none"
        />
        <div className="font-bold text-xl mb-2">Welcome</div>
        <div className="text-base text-muted-foreground mb-2">{MESSAGES[step]}</div>
        <Button className="mt-2" onClick={next} autoFocus>
          {step < MESSAGES.length - 1 ? "Next" : "Start"}
        </Button>
      </div>
    </div>
  );
};
