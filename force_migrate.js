const { spawn } = require('child_process');

const migrate = spawn('npx.cmd', ['prisma', 'migrate', 'dev', '--name', 'phase2_perf_indexes', '--create-only'], {
  env: process.env,
  cwd: process.cwd()
});

migrate.stdout.on('data', (data) => {
  const str = data.toString();
  console.log('stdout:', str);
  if (str.toLowerCase().includes('y/n') || str.includes('If there are existing duplicate values, this will fail')) {
    console.log('Answering YES');
    migrate.stdin.write('y\n');
  }
});

migrate.stderr.on('data', (data) => {
  console.error('stderr:', data.toString());
});

migrate.on('close', (code) => {
  console.log(`child process exited with code ${code}`);
});
