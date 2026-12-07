/* KNPL launch settings shared by the Fixture Centre, Dream XI and FlexCards.
   Set from the KNPL Admin Desk (Launch tab): CricHeroes tournament link, TENVOX Relay feed, and demo/live per app. */
(function () {
  var API = 'https://knpl7-finance-api.sobhapremierleague2020.workers.dev/auction/launch';
  var KL = window.KL = {
    cfg: null,
    get: function () { return fetch(API + '?t=' + Math.floor(Date.now() / 20000)).then(function (r) { return r.json(); }).then(function (j) { KL.cfg = j.ok ? j.cfg : null; return KL.cfg; }).catch(function () { return null; }); },
    isLive: function (app) { return !!(KL.cfg && KL.cfg.apps && KL.cfg.apps[app] && KL.cfg.apps[app].live); },
    tournamentUrl: function () { return (KL.cfg && KL.cfg.tournament && KL.cfg.tournament.url) || ''; },
    /* read a file of the TENVOX Relay feed (live.json, results.json) and make sure it is the configured tournament */
    feed: function (name) {
      if (!KL.cfg) return Promise.reject(new Error('Launch settings not loaded'));
      return fetch(KL.cfg.relay.feed + name + '?t=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('Relay feed not found'); return r.json(); }).then(function (d) {
        if (d.tournament && KL.cfg.tournament.id && String(d.tournament.id) !== String(KL.cfg.tournament.id)) throw new Error('The relay is publishing a different tournament');
        return d;
      });
    }
  };
})();
