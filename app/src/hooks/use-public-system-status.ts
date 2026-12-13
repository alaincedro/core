import { useEffect, useState } from "react";

export type PublicSystemStatus = {
  accountRegistrationEnabled?: boolean;
  monthlyPlanEnabled?: boolean;
  yearlyPlanEnabled?: boolean;
  proMonthlyPrice?: string | null;
  proYearlyPrice?: string | null;
  billingEnabled?: boolean;
};

let statusRequest: Promise<PublicSystemStatus> | undefined;

function loadPublicSystemStatus(): Promise<PublicSystemStatus> {
  if (!statusRequest) {
    statusRequest = fetch("/api/system/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Public system status unavailable");
        return (await response.json()) as PublicSystemStatus;
      })
      .catch(() => ({}));
  }
  return statusRequest;
}

/** Shares one public status request across every mounted marketing component. */
export function usePublicSystemStatus() {
  const [status, setStatus] = useState<PublicSystemStatus>({});

  useEffect(() => {
    let mounted = true;
    void loadPublicSystemStatus().then((value) => {
      if (mounted) setStatus(value);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const registrationEnabled = Boolean(status.accountRegistrationEnabled);
  return {
    status,
    registrationEnabled,
    accountHref: registrationEnabled ? "/account?mode=register" : "/account",
  };
}
