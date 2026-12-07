import { runAllBenchmarks } from './benchmark-suite';

async function main() {
  console.log('====================================================');
  console.log('AI VATHI — PHASE 3 TEACHING ENGINE BENCHMARK RUNNER');
  console.log('====================================================\n');

  const { results, allPassed, totalDurationMs } = await runAllBenchmarks();

  results.forEach((r, idx) => {
    const symbol = r.passed ? '✓' : '✗';
    const status = r.passed ? 'PASS' : 'FAIL';
    console.log(
      `[${idx + 1}/${results.length}] ${symbol} [${status}] ${r.name} (${r.durationMs}ms) - Assertions: ${r.assertionsPassed}/${r.totalAssertions}`
    );
    if (!r.passed && r.error) {
      console.error(`      Error: ${r.error}`);
    }
  });

  console.log('\n----------------------------------------------------');
  console.log(`TOTAL BENCHMARKS: ${results.length}`);
  console.log(`PASSED: ${results.filter((r) => r.passed).length}`);
  console.log(`FAILED: ${results.filter((r) => !r.passed).length}`);
  console.log(`EXECUTION TIME: ${totalDurationMs}ms`);
  console.log(`OVERALL STATUS: ${allPassed ? 'ALL BENCHMARKS PASSED' : 'BENCHMARKS FAILED'}`);
  console.log('----------------------------------------------------');

  if (!allPassed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal benchmark runner error:', err);
  process.exit(1);
});
