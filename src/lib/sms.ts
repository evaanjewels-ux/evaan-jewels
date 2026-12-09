import { getErpSettings } from "@/models/ErpSettings";

export async function sendSaleSms(params: {
  phone: string;
  billNumber: string;
  amount: number;
  customerName?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const settings = await getErpSettings();
  if (!settings.smsOnSale) {
    return { sent: false, reason: "SMS on sale is disabled" };
  }
  if (settings.smsProvider === "none" || !settings.smsApiKey) {
    return { sent: false, reason: "SMS provider not configured" };
  }

  const message = (settings.smsTemplate || "")
    .replace("{{billNumber}}", params.billNumber)
    .replace("{{amount}}", String(Math.round(params.amount)))
    .replace("{{customerName}}", params.customerName || "Customer");

  const phone = params.phone.replace(/\D/g, "");
  if (phone.length < 10) {
    return { sent: false, reason: "Invalid phone" };
  }

  try {
    if (settings.smsProvider === "msg91") {
      // Lightweight MSG91 flow — requires template/flow id in some accounts;
      // we send via SMS API when key is present.
      const res = await fetch("https://control.msg91.com/api/v5/flow/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authkey: settings.smsApiKey,
        },
        body: JSON.stringify({
          sender: settings.smsSenderId || "EVAANJ",
          short_url: "0",
          recipients: [{ mobiles: `91${phone.slice(-10)}`, message }],
        }),
      });
      if (!res.ok) {
        return { sent: false, reason: `MSG91 error ${res.status}` };
      }
      return { sent: true };
    }

    if (settings.smsProvider === "twilio") {
      // Expect smsApiKey as "ACCOUNT_SID:AUTH_TOKEN" and senderId as From number
      const [sid, token] = settings.smsApiKey.split(":");
      if (!sid || !token || !settings.smsSenderId) {
        return { sent: false, reason: "Twilio credentials incomplete" };
      }
      const body = new URLSearchParams({
        To: `+91${phone.slice(-10)}`,
        From: settings.smsSenderId,
        Body: message,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization:
              "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body,
        }
      );
      if (!res.ok) {
        return { sent: false, reason: `Twilio error ${res.status}` };
      }
      return { sent: true };
    }

    // custom — POST to webhook URL stored in smsApiKey
    const res = await fetch(settings.smsApiKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: phone.slice(-10),
        message,
        senderId: settings.smsSenderId,
      }),
    });
    if (!res.ok) {
      return { sent: false, reason: `Custom SMS webhook ${res.status}` };
    }
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      reason: error instanceof Error ? error.message : "SMS failed",
    };
  }
}
