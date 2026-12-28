const fs = require('fs');
const path = require('path');
const nav = [
  '/dashboard/notifications',
  '/dashboard/ai-marketing/history',
  '/dashboard/ai-marketing/templates',
  '/dashboard/brand/profile',
  '/dashboard/brand/products',
  '/dashboard/brand/services',
  '/dashboard/brand/offers',
  '/dashboard/brand/audience',
  '/dashboard/create/creative',
  '/dashboard/create/video',
  '/dashboard/campaigns',
  '/dashboard/campaigns/templates',
  '/dashboard/automation/new',
  '/dashboard/social/connect'
];
nav.forEach(p => {
  const dir = path.join('apps/web/src/app', p);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'page.tsx'), `
export default function Page() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Coming Soon</h1>
      <p className="text-ink-muted">This capability is currently being provisioned.</p>
    </div>
  );
}
    `.trim());
    console.log('Created: ' + p);
  }
});
