import { BenchmarkFixture } from './types';
import { MATH_TRIANGLE_FIXTURE } from './math-triangle.fixture';
import { PHYSICS_NEWTON_FIXTURE } from './physics-newton.fixture';
import { CHEMISTRY_ACID_METAL_FIXTURE } from './chemistry-acid-metal.fixture';
import { BIOLOGY_PHOTOSYNTHESIS_FIXTURE } from './biology-photosynthesis.fixture';
import { HISTORY_REVOLT_1857_FIXTURE } from './history-revolt-1857.fixture';
import { GRAMMAR_NOUN_PRONOUN_FIXTURE } from './grammar-noun-pronoun.fixture';
import { TAMIL_PHOTOSYNTHESIS_FIXTURE } from './tamil-photosynthesis.fixture';

export * from './types';
export * from './math-triangle.fixture';
export * from './physics-newton.fixture';
export * from './chemistry-acid-metal.fixture';
export * from './biology-photosynthesis.fixture';
export * from './history-revolt-1857.fixture';
export * from './grammar-noun-pronoun.fixture';
export * from './tamil-photosynthesis.fixture';

export const ALL_BENCHMARK_FIXTURES: BenchmarkFixture[] = [
  MATH_TRIANGLE_FIXTURE,
  PHYSICS_NEWTON_FIXTURE,
  CHEMISTRY_ACID_METAL_FIXTURE,
  BIOLOGY_PHOTOSYNTHESIS_FIXTURE,
  HISTORY_REVOLT_1857_FIXTURE,
  GRAMMAR_NOUN_PRONOUN_FIXTURE,
  TAMIL_PHOTOSYNTHESIS_FIXTURE,
];
