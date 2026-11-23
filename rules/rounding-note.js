'use strict';

const { IRP_URL, IRP_VALUES_URL } = require('./common');

module.exports = {
  id: 'IRP-ROUNDING-NOTE',
  description: 'Differences within a published IRP ±₹1 tolerance are rounding notes, not bugs.',
  source: `${IRP_URL}; ${IRP_VALUES_URL}`,
  check() {
    return [];
  },
};
