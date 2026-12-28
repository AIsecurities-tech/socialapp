import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@socialapp/db";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secretKey || !webhookSecret) {
    return NextResponse.json({ error: "Stripe webhooks are not configured." }, { status: 503 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });

  const stripe = new Stripe(secretKey, { apiVersion: "2024-06-20" });
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
        await upsertSubscriptionFromStripe(event.data.object as Stripe.Subscription);
        break;
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await prisma.subscription.updateMany({ where: { stripeSubscriptionId: subscription.id }, data: { status: "CANCELLED" } });
        break;
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        if (invoice.subscription) await prisma.subscription.updateMany({ where: { stripeSubscriptionId: String(invoice.subscription) }, data: { status: "PAST_DUE" } });
        break;
      }
      case "invoice.paid":
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        if (invoice.subscription) {
          const subscriptionId = String(invoice.subscription);
          await prisma.subscription.updateMany({ where: { stripeSubscriptionId: subscriptionId }, data: { status: "ACTIVE" } });
          // Provision credits for the new billing cycle
          const sub = await prisma.subscription.findFirst({ where: { stripeSubscriptionId: subscriptionId }, include: { plan: true } });
          if (sub && sub.plan) {
            const currentBalance = await prisma.creditTransaction.aggregate({
              where: { workspaceId: sub.workspaceId },
              _sum: { amount: true }
            }).then(agg => agg._sum.amount || 0);

            await prisma.creditTransaction.create({
              data: {
                workspaceId: sub.workspaceId,
                amount: sub.plan.credits,
                reason: `Invoice paid for subscription ${subscriptionId}`,
                balanceAfter: currentBalance + sub.plan.credits,
              },
            });
          }
        }
        break;
      }
      default:
        break;
    }
  } catch (error) {
    // Return a failure so Stripe retries rather than silently losing state.
    // eslint-disable-next-line no-console
    console.error("[stripe-webhook] event processing failed", { eventId: event.id, eventType: event.type, error });
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

async function upsertSubscriptionFromStripe(subscription: Stripe.Subscription) {
  const workspaceId = subscription.metadata?.workspaceId;
  const planId = subscription.metadata?.planId;
  if (!workspaceId || !planId) throw new Error("Subscription metadata is incomplete.");

  const [workspace, plan] = await Promise.all([
    prisma.workspace.findUnique({ where: { id: workspaceId }, select: { id: true } }),
    prisma.plan.findUnique({ where: { id: planId }, select: { id: true, isActive: true } }),
  ]);
  if (!workspace || !plan?.isActive) throw new Error("Subscription metadata references an invalid workspace or plan.");

  await prisma.subscription.upsert({
    where: { workspaceId },
    create: {
      workspaceId,
      planId,
      status: mapStripeStatus(subscription.status),
      stripeCustomerId: String(subscription.customer),
      stripeSubscriptionId: subscription.id,
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    },
    update: {
      planId,
      status: mapStripeStatus(subscription.status),
      stripeCustomerId: String(subscription.customer),
      stripeSubscriptionId: subscription.id,
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    },
  });
}

function mapStripeStatus(status: Stripe.Subscription.Status): "ACTIVE" | "PAST_DUE" | "CANCELLED" | "TRIALING" {
  if (status === "active") return "ACTIVE";
  if (status === "past_due" || status === "unpaid") return "PAST_DUE";
  if (status === "trialing") return "TRIALING";
  return "CANCELLED";
}
