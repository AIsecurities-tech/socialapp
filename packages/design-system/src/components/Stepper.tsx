import React from "react";

export interface StepperStep {
  id: number;
  label: string;
  desc?: string;
}

export interface StepperProps {
  steps: StepperStep[];
  currentStep: number;
  label?: string;
}

export function Stepper({ steps, currentStep, label = "Progress" }: StepperProps) {
  return (
    // `min-w-0 max-w-full` is what makes overflow-x-auto actually clip here.
    // As a flex/grid child the nav defaults to min-width:auto, so it grew to the
    // 473px content width of `min-w-max` below and pushed the whole page into a
    // 50px horizontal scroll at 390px instead of scrolling within itself.
    <nav aria-label={label} className="w-full min-w-0 max-w-full overflow-x-auto">
      <ol className="flex min-w-max items-start sm:min-w-0">
        {steps.map((step, index) => {
          const complete = currentStep > step.id;
          const current = currentStep === step.id;
          return (
            <li key={step.id} className="flex min-w-28 flex-1 items-start">
              <div className="flex min-w-24 flex-col items-center px-2 text-center" aria-current={current ? "step" : undefined}>
                <span className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold ${
                  current
                    ? "border-primary-700 bg-primary-700 text-white"
                    : complete
                      ? "border-primary-700 bg-primary-100 text-primary-900"
                      : "border-ink/15 bg-surface text-ink-muted"
                }`}>
                  <span aria-hidden="true">{complete ? "✓" : step.id}</span>
                  <span className="sr-only">{complete ? "Completed" : current ? "Current step" : "Upcoming step"}</span>
                </span>
                <span className={`mt-2 text-xs font-semibold sm:text-sm ${current || complete ? "text-ink" : "text-ink-muted"}`}>{step.label}</span>
                {step.desc && <span className="mt-0.5 hidden text-xs text-ink-muted lg:block">{step.desc}</span>}
              </div>
              {index < steps.length - 1 && (
                <span aria-hidden="true" className={`mt-[18px] h-0.5 min-w-6 flex-1 ${complete ? "bg-primary-700" : "bg-ink/10"}`} />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
