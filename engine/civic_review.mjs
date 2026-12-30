// Retain the retired civic systems for developer regression coverage only.
// No normal match or lobby option exposes this review harness.
export const civicReview=()=>process.env.AON_TEST_CIVIC_REVIEW==='1'
