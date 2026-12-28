import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { formatPublicPlan } from '../../lib/public-plans';
import { PricingPlans } from './Sections';
import { FestivalSection, PublishedTestimonials } from './PublicEditorial';

test('paid cards use the supplied price in paise, GST, credit limit and plan identifier', () => {
  const plan = formatPublicPlan({ name: 'STUDIO', priceMonthlyCents: 12345678, priceMonthlyUsdCents: 2900, credits: 987654, textGenLimit: 51, imageGenLimit: 9, videoGenLimit: 3, maxPlatforms: 2, maxBrands: 1, maxUsers: 4, advancedAiEnabled: false, automationEnabled: true });
  const html = render(createElement(PricingPlans, { plans: [plan] }));
  for (const text of ['₹1,23,456.78', '+ GST', 'INR (₹)', 'USD ($)', '9,87,654 credits a month', '51 text generations', '/signup?plan=studio']) assert.ok(html.includes(text), text);
  const empty = render(createElement(PricingPlans, { plans: [] }));
  assert.match(empty, /No paid plans/);
  assert.doesNotMatch(empty, /signup|₹/);
});

test('festival examples never become dated events when the calendar is empty', () => {
  const empty = render(createElement(FestivalSection, { festivals: [] }));
  assert.match(empty, /No upcoming festival dates/);
  assert.equal(empty.match(/>Example</g)?.length, 2);
  assert.doesNotMatch(empty, /<time/);
  const populated = render(createElement(FestivalSection, { festivals: [{ id: 'fixture', name: 'Fixture festival', date: new Date('2030-01-13T19:00:00Z') }] }));
  assert.match(populated, /Fixture festival/);
  assert.match(populated, /14 January 2030/);
  assert.doesNotMatch(populated, /No upcoming/);
});

test('no testimonial heading or wrapper without a quote; populated quotes retain attribution', () => {
  assert.equal(render(createElement(PublishedTestimonials, { testimonials: [] })), '');
  const html = render(createElement(PublishedTestimonials, { testimonials: [{ id: 'fixture', authorName: 'Fixture author', company: null, authorRole: null, quote: 'Fixture quotation.' }] }));
  assert.match(html, /<blockquote[^>]*>Fixture quotation\.<\/blockquote>/);
  assert.match(html, /Fixture author/);
});
