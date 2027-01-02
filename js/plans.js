/*
 * Mitgelieferte Klassenarbeiten (offline). Jede id wird auf einem Gerät genau einmal eingetragen,
 * solange das Datum nicht vorbei ist. lessons: 'all' = alle Lektionen, die dann auf dem Gerät sind.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VocabPlans = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    list: [{ id: 'arbeit-2027-01-11', title: 'Klassenarbeit Unit 2 und 3', date: '2027-01-11', lessons: 'all' }]
  };
});
