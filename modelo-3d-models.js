// Each resolved entry owns its controller and exact internal values for this session.
export function createModelCache(load) {
  const entries = new Map();
  let generation = 0;
  return {
    invalidate() { generation++; },
    async request(sex) {
      if (sex !== 'male' && sex !== 'female') throw new RangeError('Unknown model');
      const ticket = ++generation;
      if (!entries.has(sex)) {
        const pending = Promise.resolve().then(() => load(sex)).catch(error => {
          entries.delete(sex);
          throw error;
        });
        entries.set(sex, pending);
      }
      try {
        const entry = await entries.get(sex);
        return ticket === generation ? entry : null;
      } catch (error) {
        if (ticket === generation) throw error;
        return null;
      }
    }
  };
}
