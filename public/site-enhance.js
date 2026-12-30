/**
 * Injected into the bundled marketing page by the Worker, alongside site-hook.js
 * (see src/index.ts). Adds the things the generated bundle does not have:
 *
 *   - a live Google Maps embed where the Contact page has a placeholder slot
 *   - Instagram, Discord and directions buttons on the Contact page
 *   - the liability waiver call-to-action on the Games page
 *   - the real game-day schedule, replacing the export's sample games
 *   - a photo gallery on the home page, in place of the invented game modes
 *   - the field's own photographs on the About page, in place of the stock ones
 *   - the field's badge in the nav and the footer, in place of the export's
 *     "CR" tiles
 *   - a working navigation menu on phones
 *   - copy with no em dashes in it, the bundle's own included
 *   - the Private Parties & Birthdays page, where the mock Book page was
 *   - a Schedule page with the season's dates, which the bundle never had
 *
 * It also corrects what the export made up: the field's phone number, address
 * and email, its "open Sat + Sun" status, its 40-acre Woodland field, and the
 * footer's stand-in operator name. Anything the export invented and this file
 * does not replace is a bug.
 *
 * It also takes things away: the Book page's booking form, which was a mock; the
 * per-game player counts, which were sample numbers with nothing behind them;
 * and the copy that repeated itself, from the Games page safety brief -- a
 * paraphrase of the Rules page -- down to the FAQ entries answered elsewhere.
 * Sign-up is per event, through the registration form linked from each game day
 * in EVENTS below.
 *
 * Three properties of the host page shape all of this.
 *
 * First, the loader replaces the whole document (`documentElement.replaceWith`)
 * once the bundle unpacks, so nothing this script puts in the DOM at load time
 * survives. Second, the page is a React app that re-renders on every navigation,
 * so anything added to a container it owns can be dropped again. Both are
 * answered the same way: every addition below is idempotent, and a
 * MutationObserver on `document` -- the one node that is never replaced --
 * reapplies them.
 *
 * Third, and least obvious: the bundle's runtime builds its React tree by
 * reading `<x-dc>`'s innerHTML, and whether that happens before or after this
 * script first runs is a race. If it happens after, our elements are swept into
 * that template and every one React renders is a *clone* -- so a listener bound
 * to the node we created belongs to a node that is no longer on the page. That
 * is why nothing here binds listeners to elements. Every interaction is
 * delegated from `document`, which survives cloning, re-rendering and the
 * document swap alike; it is the same trick site-hook.js uses on the bundle's
 * own buttons.
 */
(function () {
  'use strict';

  var INSTAGRAM_URL = 'https://www.instagram.com/coyote__ridge/';
  var INSTAGRAM_HANDLE = '@coyote__ridge';
  var DISCORD_URL = 'https://discord.com/invite/k8CXcKvjGg';
  var FIELD_ADDRESS = '84572 Territorial Hwy, Eugene, OR';
  var FIELD_PHONE = '541-799-6823';
  var FIELD_PHONE_HREF = 'tel:+15417996823';
  var FIELD_EMAIL = 'coyoteridgeairsoft@gmail.com';
  var FOOTER_LEGAL = '© 2026 Coyote Ridge Airsoft';

  /**
   * The field's badge, shown in the nav and the footer in place of the export's
   * "CR" tiles.
   *
   * Served straight from Workers Assets like the gallery photographs. It is not
   * assumed to be there: the swap below waits for the file to load and leaves
   * the "CR" tiles alone if it does not, so a missing or misnamed file costs the
   * page its logo rather than its brand.
   */
  var LOGO_SRC = '/img/logo.png';

  /**
   * The waiver every player signs. This used to be `/waiver`, the in-house page
   * backed by `POST /api/waiver/sign`; the field collects signatures on a Google
   * Form instead, so every waiver link on the marketing page points there.
   *
   * It is off-origin, which matters twice below: the links that use it are built
   * with externalLink() so they open in a new tab rather than dropping visitors
   * out of the site, and site-hook.js leaves off-origin anchors alone, so none of
   * them can be mistaken for one of the bundle's mock booking buttons.
   *
   * `/waiver`, `/register` and the API behind them are untouched and still live
   * at their URLs — this changes where the marketing page points, nothing else.
   */
  var WAIVER_URL =
    'https://docs.google.com/forms/d/e/1FAIpQLScF4dQoVeV7ocSxWfxiJy2iJOk4NLe63kIB5EHBkLw38KxDcA/viewform?usp=header';

  /**
   * The hero's two status chips. The export shipped "OPEN SAT + SUN" beside a
   * "NEXT GAME: SAT 08:30" that was pinned to its sample schedule; the field
   * opens for the scheduled events in EVENTS and nothing else, so the first is
   * rewritten and the second — which would need updating after every game day to
   * stay true — goes.
   */
  var FIELD_STATUS = '● FIELD STATUS: OPEN FOR SCHEDULED EVENTS ONLY';

  /** Sat + Sun opening hours the field does not keep. */
  var CONTACT_GAME_DAYS = 'Scheduled events only · 9:00 AM – 4:00 PM';

  /** The export's hero coordinates are in Minnesota. These are not coordinates. */
  var HERO_EYEBROW = 'Eugene, Oregon · Outdoor woodland field';

  /**
   * The size chip on the Woodland card, under "The battleground" on the home
   * page. The export sized its invented field at 40 acres; Coyote Ridge is 4.5.
   *
   * Matched on the chip's text rather than its position, so the type chip beside
   * it can never be overwritten by mistake -- and, like every other match on the
   * bundle's own copy here, reword it in the export and the export's number
   * comes back.
   */
  var BUNDLE_FIELD_SIZE = '40 acres';
  var FIELD_SIZE = '4.5 ACRES';

  /**
   * The game days, and the only place to edit them. Each `url` is that day's
   * registration form; a game day without one would have no way to sign up, so
   * every entry needs it.
   *
   * No spots or capacity here on purpose. The export showed "6 / 40 spots left"
   * from sample data with nothing behind it, which reads as live availability
   * and is worse than showing nothing.
   *
   * No blurb either: every game day ran the same one sentence under its title,
   * which said nothing the chips and the schedule intro do not already say.
   *
   * Two fields are optional and exist for the days an open play row cannot
   * describe on its own:
   *
   *   `chips`   extra chips beside the time, for what a title cannot carry
   *             (night games, camping). Omit it and the row shows the time and
   *             "Everyone welcome", the same as every other day.
   *   `schedule` the day's run of show, as { time, label } pairs listed under
   *             the title. For a day whose arrival times matter more than one
   *             chip can say; omit it and the row has no list.
   *   `pricing` this day's prices in place of PRICING below. Only set it when
   *             the day really is priced differently -- an open play day left
   *             with its own copy of the standard prices is a second place to
   *             forget when they change.
   *
   * The list can be empty. The Games page and the home page's list then say
   * so and point to the Schedule page, and the Schedule page drops its "See
   * upcoming games" button, which would only lead back to that note.
   */
  var EVENTS = [];

  /** The open play prices, used by every game day that does not set its own. */
  var PRICING = [
    { label: 'Early bird', value: '$30' },
    { label: 'Registration', value: '$35' },
  ];

  var FEATURES = [
    'Anyone welcome',
    'Safe & fair gameplay',
    'Objective based games',
    'Chrono & med on site',
    'Bring your own gear',
  ];

  /**
   * The home page gallery, and the only place to edit it. Files live in
   * `public/img/` and are served straight from Workers Assets.
   *
   * It replaces the export's "Five ways to run the field" — five invented game
   * modes with invented player counts, in the same register as the sample
   * schedule and the mock booking form. Photographs of the actual field say more
   * about a game day than a made-up mode list, and cannot go stale.
   *
   * `wide` spans two columns. Exactly one entry carries it, which is what makes
   * the seven photos fill the four-column grid to the edge — two full rows, no
   * ragged tail. Adding or removing a photo means re-checking that arithmetic.
   */
  var GALLERY = [
    {
      src: '/img/game-day-group.jpg',
      alt: 'Everyone at a game day together for a group photo',
      wide: true,
    },
    {
      src: '/img/wooded-hillside.jpg',
      alt: 'A player moving up the steep, fern-covered hillside through the trees',
    },
    {
      src: '/img/wooden-barricade.jpg',
      alt: 'A player firing over a wooden barricade into the treeline',
    },
    {
      src: '/img/tarp-barricade.jpg',
      alt: 'A player pushing past a tarp barricade with a scoped rifle up',
    },
    {
      src: '/img/tire-stack.jpg',
      alt: 'A player holding an angle between a tree and a stack of tires',
    },
    {
      src: '/img/squad-treeline.jpg',
      alt: 'A squad regrouping in the trees between objectives',
    },
    {
      src: '/img/structure-overwatch.jpg',
      alt: "A player on overwatch beside one of the field's wooden structures",
    },
  ];

  /**
   * The About page's photographs, and the only place to edit them. Files live in
   * `public/img/` alongside the home page gallery's and are served the same way.
   *
   * The export shipped seven stock photographs on that page: one filling the
   * card beside "Built by players, for players", and six in the "On the field"
   * grid. These are the field's own, so the page shows the place a visitor is
   * reading about rather than a stand-in for it.
   *
   * ABOUT_CARD is the tall card beside the opening copy. The lineup is the right
   * photo for a section about who plays here.
   */
  var ABOUT_CARD = {
    src: '/img/team-lineup.jpg',
    alt: 'Players lined up in the trees at the start of a game day',
  };

  /**
   * The "On the field" photographs, in the order they scroll past.
   *
   * The export drew these as a three-column grid, which meant the section could
   * only ever hold as many photos as fitted above the fold -- and the count was
   * not free-form either, because the cell spans had to add up to whole rows.
   * enhanceAboutPhotos() hides that grid and builds a horizontal strip instead:
   * a row of fixed-height cells that scrolls sideways, so the list below can be
   * as long as there are photographs worth showing and adding one is only ever
   * adding one line here.
   *
   * `portrait` is the only shape hint left. Cells are a uniform height and take
   * their width from it -- landscape ones are wide, portrait ones narrow -- so a
   * photo taken upright is not cropped to a band across its middle.
   */
  var ABOUT_GALLERY = [
    {
      src: '/img/group-netting-wall.jpg',
      alt: 'The whole game day lined up for a group photo against the netting',
    },
    {
      src: '/img/flag-barricade.jpg',
      alt: 'A player kneeling behind a wooden barricade below the flag',
    },
    {
      src: '/img/tree-corner-shot.jpg',
      alt: 'A player leaning past a tree to shoot down the trail',
      portrait: true,
    },
    {
      src: '/img/prone-cover.jpg',
      alt: 'A player prone behind a plywood wall with a rifle up',
    },
    {
      src: '/img/prone-barrels.jpg',
      alt: 'A player going prone behind a pair of barrels to hold the treeline',
      portrait: true,
    },
    {
      src: '/img/stacked-wall.jpg',
      alt: 'A player stacked on a plywood wall, seen from behind',
    },
    {
      src: '/img/hit-call-walk.jpg',
      alt: 'A player calling a hit and walking out with a hand up',
      portrait: true,
    },
    {
      src: '/img/group-trail-lineup.jpg',
      alt: 'A team lined up on the trail at the end of a game',
    },
    {
      src: ABOUT_CARD.src,
      alt: ABOUT_CARD.alt,
      portrait: true,
    },
    {
      src: '/img/rain-huddle.jpg',
      alt: 'Players sitting out a rain shower in the grass between games',
    },
    {
      src: '/img/pair-by-the-wall.jpg',
      alt: 'A parent and child kitted up together beside the wooden wall',
      portrait: true,
    },
    {
      src: '/img/team-armbands.jpg',
      alt: 'A team waiting in the trees with pink armbands before a game',
    },
    {
      src: '/img/group-ghillie-suits.jpg',
      alt: 'A game day group photo, ghillie suits among the camouflage',
    },
    {
      src: '/img/barricade-push.jpg',
      alt: 'Two players advancing past the wooden barricades on the hillside',
    },
    {
      src: '/img/staging-break.jpg',
      alt: 'Players regrouping by the netting between games',
    },
    {
      src: '/img/group-walls-wide.jpg',
      alt: 'A big game day group photo in front of the wooden walls',
    },
    {
      src: '/img/ghillie-tire-yard.jpg',
      alt: 'Two players in ghillie suits pushing past the tire stacks',
    },
    {
      src: '/img/tank-cover-walk.jpg',
      alt: 'A young player walking the length of a big black tank used as cover',
    },
    {
      src: '/img/ghillie-squad-trail.jpg',
      alt: 'Four players in ghillie suits standing together on the trail',
      portrait: true,
    },
    {
      src: '/img/prone-blue-barrel.jpg',
      alt: 'A player prone in a boonie hat beside the blue and white barrels',
    },
    {
      src: '/img/costume-flag-objective.jpg',
      alt: 'A player in a red superhero costume holding the flag with a prop minigun',
    },
    {
      src: '/img/night-game-pair.jpg',
      alt: 'Two players in full kit with night vision at a night game',
      portrait: true,
    },
    {
      src: '/img/hoodie-tire-wall.jpg',
      alt: 'A player kneeling between a tree and a tire wall, rifle up',
    },
    {
      src: '/img/plywood-pair.jpg',
      alt: 'Two players stacked behind a plywood barricade',
    },
    {
      src: '/img/canopy-lineup.jpg',
      alt: 'Players lined up in front of the staging canopy',
    },
    {
      src: '/img/yellow-shirt-tire.jpg',
      alt: 'A player in a yellow shirt slipping past a giant tire',
    },
    {
      src: '/img/night-structure-exit.jpg',
      alt: 'A player coming out of a wooden structure at night, pistol up',
      portrait: true,
    },
    {
      src: '/img/drone-overwatch.jpg',
      alt: 'A player in black beside a structure as a drone flies past',
    },
    {
      src: '/img/barrel-stack-kneel.jpg',
      alt: 'A player kneeling behind a stack of blue oil drums',
    },
    {
      src: '/img/group-mock-casualty.jpg',
      alt: 'A team posing behind a teammate playing dead in the dirt',
      portrait: true,
    },
    {
      src: '/img/fence-corner-kneel.jpg',
      alt: 'A player kneeling by a wooden fence among the autumn leaves',
    },
    {
      src: '/img/treeline-advance.jpg',
      alt: 'A player advancing through the autumn trees, rifle up',
    },
    {
      src: '/img/night-costume-lineup.jpg',
      alt: 'Players lined up by the fence at a night game, one in a superhero costume',
      portrait: true,
    },
  ];

  /**
   * A landscape cell and the gap after it, which is what the arrow buttons hold
   * back from a page so a photo carries across the jump. Kept in step with
   * .cr-strip-cell in site-enhance.css.
   */
  var STRIP_CELL_STEP = 412;

  var GALLERY_EYEBROW = '01 / Field gallery';
  var GALLERY_HEADING = 'Shots from game day';
  var GALLERY_INTRO =
    'Every photo is from a Coyote Ridge event.';

  /* The Games page intro. It no longer counts the days in EVENTS, so it does
     not need rewriting each time that list changes; the second line is for
     when the list is empty. There is no gates line: each day's gate window is
     on its row's own chip. */
  var SCHEDULE_INTRO = EVENTS.length
    ? 'Everyone is welcome, and games run rain or shine.'
    : 'Everyone is welcome, and games run rain or shine. The 2027 dates are on the Schedule page.';

  /* The row that stands in for game days when EVENTS is empty. */
  var NO_EVENTS_TEXT = 'No game days are open for sign-up here right now.';
  var NO_EVENTS_BUTTON = 'See the 2027 schedule →';

  var SCHEDULE_DISCLAIMER = 'Dates subject to change due to weather or field conditions.';

  /**
   * The Schedule page: the season's dates at a glance, and the only place to
   * edit them. Taken from the field's 2027 schedule flyer.
   *
   * This is a different list from EVENTS on purpose. EVENTS is the Games
   * page's next few game days; this is the whole season. Every date here has
   * its own registration form (`url`, behind its Book now button), and its
   * times and prices are copied from that form -- change one and check the
   * other. A date can be in both lists.
   *
   * Open play days take the PRICING prices with their own early-bird cut-off
   * (`earlyBy`); `pricing` replaces them for a day priced differently, the
   * same as in EVENTS. `time`, `chips` and `schedule` work as they do there.
   *
   * Every date is its own row (the flyer pairs dates by month to fit one
   * poster). `day` is written out rather than computed so the page cannot
   * disagree with the flyer over a time zone; `highlight` draws the row in the
   * field's orange, the way the flyer sets off the anniversary weekend.
   *
   * The bundle has no page for this, so unlike the party page it does not take
   * one over: enhanceSchedulePage() adds its own nav item and page beside the
   * bundle's, and shows one or the other. See there for how.
   */
  var SEASON_NAV_LABEL = 'Schedule';
  var SEASON_HASH = '#schedule';
  var SEASON_EYEBROW = 'January – May';
  var SEASON_HEADING = '2027 Event Schedule';
  var SEASON_INTRO =
    'All events are Saturdays, with a Friday–Saturday anniversary weekend.';
  var SEASON_DATES = [
    {
      mon: 'JAN',
      dd: '9',
      day: 'SAT',
      title: 'Open Play',
      time: '11:30 AM – 6:00 PM',
      chips: ['Gates 10:00–11:00 AM, no late entry'],
      earlyBy: 'Jan 1',
      url: 'https://form.jotform.com/263407632050146',
    },
    {
      mon: 'JAN',
      dd: '30',
      day: 'SAT',
      title: 'Open Play / Night Games',
      time: '1:45 PM – 8:00 PM',
      chips: ['Gates 12:00–1:00 PM, no late entry'],
      earlyBy: 'Jan 15',
      url: 'https://form.jotform.com/263407746304154',
    },
    {
      mon: 'FEB',
      dd: '13',
      day: 'SAT',
      title: 'Open Play',
      time: '11:30 AM – 6:00 PM',
      chips: ['Gates 10:00–11:00 AM, no late entry'],
      earlyBy: 'Feb 1',
      url: 'https://form.jotform.com/263408345955162',
    },
    {
      mon: 'FEB',
      dd: '27',
      day: 'SAT',
      title: 'Open Play / Night Games',
      time: '1:45 PM – 8:00 PM',
      chips: ['Gates 12:00–1:00 PM, no late entry'],
      earlyBy: 'Feb 15',
      url: 'https://form.jotform.com/263407881594165',
    },
    {
      mon: 'MAR',
      dd: '13',
      day: 'SAT',
      title: 'Open Play',
      time: '11:30 AM – 6:00 PM',
      chips: ['Gates 10:00–11:00 AM, no late entry'],
      earlyBy: 'Mar 1',
      url: 'https://form.jotform.com/263408309033149',
    },
    {
      mon: 'APR',
      dd: '3',
      day: 'SAT',
      title: 'Open Play',
      time: '11:30 AM – 6:00 PM',
      chips: ['Gates 10:00–11:00 AM, no late entry'],
      earlyBy: 'Mar 20',
      url: 'https://form.jotform.com/263415969447168',
    },
    {
      mon: 'APR',
      dd: '24',
      day: 'SAT',
      title: 'Open Play',
      time: '11:30 AM – 6:00 PM',
      chips: ['Gates 10:00–11:00 AM, no late entry'],
      earlyBy: 'Apr 10',
      url: 'https://form.jotform.com/263416044487157',
    },
    {
      mon: 'MAY',
      dd: '21–22',
      day: 'FRI–SAT',
      title: 'One-Year Anniversary',
      note: 'Two-day event · overnight camping',
      highlight: true,
      schedule: [
        { time: 'Fri 1:00 PM', label: 'Gates open' },
        { time: 'Fri 4:00 PM', label: 'Games begin, field cold 1:00 AM' },
        { time: 'Sat 9:00 AM', label: 'Gates open 9:00–10:00 AM' },
        { time: 'Sat 10:30 AM', label: 'Games begin, event ends 4:00 PM' },
      ],
      pricing: [
        { label: 'Both days, early bird by Apr 15', value: '$45' },
        { label: 'Both days', value: '$55' },
        { label: 'Saturday only', value: '$35' },
      ],
      url: 'https://form.jotform.com/263407715794163',
    },
  ];

  /**
   * The Private Parties & Birthdays page, and the only place to edit it.
   *
   * It lives where the export's Book page did. That page was a mock booking
   * form, but it is a real page in the bundle, with its own nav item, footer
   * link and header, so enhancePartyPage() keeps the page and its header and
   * swaps everything under the header for what is below. The nav and footer
   * items keep the bundle's handler and only change their label, from "Book"
   * to PARTY_NAV_LABEL.
   *
   * That rename matters to more than the label. site-hook.js redirects
   * anything labelled "Book" to the Games page, so the nav item reaches this
   * page only once it reads PARTY_NAV_LABEL instead. The bundle's other
   * "Reserve" buttons still say "Reserve" and still go to the Games page.
   *
   * Party requests come in through PARTY_FORM_URL and go to the field, who
   * confirm the date, gear and final quote before taking any payment. Nothing
   * on this page is paid for online.
   */
  var PARTY_NAV_LABEL = 'Parties';
  var BUNDLE_BOOK_LABEL = 'book';
  var BUNDLE_BOOK_HEADING = 'book a game';
  var PARTY_FORM_URL = 'https://form.jotform.com/263054341587156';

  var PARTY_EYEBROW = 'Book the whole field';
  var PARTY_HEADING = 'Private Parties & Birthdays';
  var PARTY_PACKAGES = [
    {
      name: 'Three-hour session',
      price: '$600',
      lines: ['Up to 8 players included', 'Additional players $60 each', '1,000 BBs per player'],
    },
    {
      name: 'Five-hour session',
      price: '$850',
      lines: ['Up to 8 players included', 'Additional players $85 each', '2,000 BBs per player'],
    },
  ];

  var PARTY_PACKAGE_NOTES = [
    'Smaller groups are welcome, but the full package minimum still applies.',
    'Additional players are subject to availability.',
    'Additional BBs are available for purchase. Food and drinks aren’t included.',
    'Session time includes check-in, gear fitting, safety briefing, games, and breaks.',
  ];

  var PARTY_INCLUDES = [
    'Private field access during the reserved session',
    'A referee to organize games',
    'A rental gun with battery for each player',
    'A full-face mask for each player',
  ];

  /** What the request form asks for, listed beside its button. */
  var PARTY_REQUEST_ITEMS = [
    'Organizer’s name, phone number, and email',
    'Preferred date and start time, plus an alternate date',
    'Three-hour or five-hour package',
    'Expected player count and player ages',
    'Number needing rental gear',
    'Occasion and any questions or special requests',
  ];

  /**
   * The terms, one panel each. `list` and `link` are optional: a list goes
   * after the first paragraph, and a link goes at the end of the panel.
   */
  var PARTY_POLICIES = [
    {
      title: 'Equipment availability',
      paras: [
        'Rental equipment is available by reservation. Please contact us to confirm ' +
          'availability for your group size and preferred date.',
        'Players bringing their own gear are welcome. Let us know when requesting ' +
          'your booking.',
      ],
    },
    {
      title: 'Booking deposit',
      paras: [
        'A 25% booking deposit is required after we confirm availability. This is ' +
          'applied toward the total party price, with the remaining balance due ' +
          'before play begins.',
        'The deposit increases accordingly for additional players. The date is ' +
          'reserved once the deposit is paid and the booking is confirmed.',
      ],
      list: ['Three hours: $150 booking deposit', 'Five hours: $212.50 booking deposit'],
    },
    {
      title: 'Cancellations & rescheduling',
      paras: [
        'The booking deposit is nonrefundable if the customer cancels or doesn’t ' +
          'attend. One reschedule is allowed with at least seven days’ notice, ' +
          'subject to availability.',
        'If Coyote Ridge cancels because of unsafe conditions or another issue on ' +
          'our end, customers can choose a refund or reschedule.',
        'Final player count is due 72 hours before the event and determines the ' +
          'minimum billed total, subject to the package minimum.',
      ],
    },
    {
      title: 'Refundable equipment deposit',
      paras: [
        'A separate $150 equipment security deposit is collected from the adult ' +
          'organizer before rental gear is issued. This is additional to the party ' +
          'price and is returned after equipment inspection if no deductions are ' +
          'needed.',
        'Documented damage caused by misuse or negligence, or missing equipment, ' +
          'may be deducted. Normal wear and mechanical failures aren’t charged to ' +
          'customers. Any deductions will be itemized, and responsibility for ' +
          'damage or loss isn’t limited to the deposit amount.',
      ],
    },
    {
      title: 'Required forms',
      paras: [
        'Every player must complete the participation waiver. A parent or legal ' +
          'guardian must complete it for minors.',
        'Adult renters, or parents/guardians of minor renters, must also sign the ' +
          'rental equipment agreement. The rental agreement is filled out on site ' +
          'at check-in, before any gear is issued.',
      ],
      link: { label: 'Sign the waiver →', href: WAIVER_URL },
    },
  ];

  /**
   * FAQ entries taken off the About page, matched on the question as the export
   * wrote it. Normalised the same way as everything else here, so case and
   * spacing do not matter -- but the wording does: change the question in the
   * bundle and the entry comes back.
   *
   * "What should I bring?" and "What if it rains?" go for the same reason the
   * game-day blurb did: the gear question below answers the first, and the
   * schedule intro already says games run rain or shine.
   */
  var HIDDEN_FAQ_QUESTIONS = [
    'how old do i have to be?',
    'can i book for a group or party?',
    'what should i bring?',
    'what if it rains?',
  ];

  /**
   * The one FAQ entry left, with its answer rewritten. Keyed on the question the
   * same way HIDDEN_FAQ_QUESTIONS is, and just as dependent on it: reword the
   * question in the bundle and the export's own answer comes back.
   *
   * The export's answer listed what to wear and said nothing about rentals,
   * which is the thing players actually turn up expecting. Rentals exist only
   * for private parties, so the answer says that rather than "not available".
   */
  var FAQ_ANSWERS = [
    [
      'do i need my own gear?',
      'For open play, yes. Every player brings their own marker, mask and BBs. ' +
        'Rental gear comes with a private party package.',
    ],
  ];

  /**
   * The footer's "Play" column. Its three entries were never links -- plain
   * spans naming services the field does not sell separately -- so the column
   * goes whole rather than leaving a heading over an empty space. Matching any
   * one of the three finds it, so re-wording a single entry does not bring the
   * column back.
   */
  var HIDDEN_FOOTER_LINKS = ['open play', 'private events', 'beginner sessions'];

  var EM_DASH = '—';

  /**
   * Em dashes, taken out of the bundle's copy.
   *
   * Pairs of [the sentence as the export wrote it, the sentence rewritten].
   * Rewritten, not patched: a dash stands where a comma, a colon or a full stop
   * belongs, and which one belongs is a per-sentence question -- so these are
   * written out rather than generated. Same brittleness as HIDDEN_FAQ_QUESTIONS:
   * reword one of these in the bundle and its dash comes back, which the sweep
   * below then catches.
   *
   * A list rather than a map because it is only ever consulted for a text node
   * that already contains a dash, which is a handful of nodes on any page.
   *
   * Four of these are on screens no longer reachable (the Book page's header
   * copy and booking form, both replaced by the party page, and the
   * group-booking and rain FAQ entries that are hidden on the About page). They
   * are here so that the page has no em dashes in it rather than none you can
   * currently get to -- if any of them ever comes back, it comes back rewritten.
   */
  var BUNDLE_REWRITES = [
    [
      'Rotating objectives every game day. Marshals brief every round ' +
        EM_DASH +
        ' no experience required.',
      'Rotating objectives every game day. Marshals brief every round, no experience ' +
        'required.',
    ],
    [
      'Lock in your slot in under two minutes. Pay nothing now ' +
        EM_DASH +
        ' settle up at the field.',
      'Lock in your slot in under two minutes. Pay nothing now, settle up at the field.',
    ],
    [
      // Follows "…the notorious <span>Castle</span>", so the replacement opens
      // on the comma with no leading space of its own.
      EM_DASH +
        ' a stronghold on the hillside overlooking much of the battlefield. Holding it ' +
        'is a serious tactical advantage, making it the most contested objective we run.',
      ', a stronghold on the hillside overlooking much of the battlefield. Holding it ' +
        'is a serious tactical advantage, making it the most contested objective we run.',
    ],
    [
      'Bringing a squad? Great ' + EM_DASH + ' everyone books here',
      'Bringing a squad? Great, everyone books here',
    ],
    [
      'Absolutely. Bring your squad ' +
        EM_DASH +
        ' book everyone in one reservation and we’ll set aside a staging area. For ' +
        'private field buyouts, hit the contact page.',
      'Absolutely, bring your squad. Book everyone in one reservation and we’ll set ' +
        'aside a staging area. For private field buyouts, hit the contact page.',
    ],
    [
      'Games run rain or shine. We only cancel for lightning or unsafe conditions ' +
        EM_DASH +
        ' you’ll get an email if a game is called.',
      'Games run rain or shine. We only cancel for lightning or unsafe conditions, and ' +
        'you’ll get an email if a game is called.',
    ],
    [
      'Eye protection stays on until inside the designated safe zone ' +
        EM_DASH +
        ' removing it in an active area means immediate removal.',
      'Eye protection stays on until inside the designated safe zone. Removing it in an ' +
        'active area means immediate removal.',
    ],
    [
      'AR-platform replicas are NOT SMGs regardless of barrel length, stock, magazine ' +
        'or caliber conversion ' +
        EM_DASH +
        ' semi only.',
      'AR-platform replicas are NOT SMGs regardless of barrel length, stock, magazine ' +
        'or caliber conversion. Semi only.',
    ],
    [
      'Dead men don’t talk ' + EM_DASH + ' no relaying enemy positions once hit.',
      'Dead men don’t talk. No relaying enemy positions once hit.',
    ],
  ];

  var mapsQuery = encodeURIComponent('Coyote Ridge Airsoft, ' + FIELD_ADDRESS);
  // Keyless embed. The official Maps Embed API needs a billing-enabled key;
  // this form needs nothing, which is what makes it deployable as it stands.
  var MAP_EMBED_URL = 'https://www.google.com/maps?q=' + mapsQuery + '&output=embed';
  var MAP_LINK_URL = 'https://www.google.com/maps/search/?api=1&query=' + mapsQuery;

  var INSTAGRAM_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="2" y="2" width="20" height="20" rx="5"></rect>' +
    '<circle cx="12" cy="12" r="4"></circle>' +
    '<circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"></circle></svg>';

  // A chat mark rather than the Discord wordmark glyph: it sits beside the
  // Instagram icon above, and the two only read as a pair drawn in the same
  // single-weight stroke. The link text is what names the destination.
  var DISCORD_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 ' +
    '8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 8.5-8.5h.5a8.5 8.5 0 0 1 8 8v.5z"></path>' +
    '<circle cx="9.5" cy="11.5" r="1.1" fill="currentColor" stroke="none"></circle>' +
    '<circle cx="14.5" cy="11.5" r="1.1" fill="currentColor" stroke="none"></circle></svg>';

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function externalLink(href, className) {
    var a = el('a', className);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  function normalise(text) {
    return (text || '').replace(/[→➔➤>]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  /**
   * Writes text and attributes onto the bundle's own nodes only when the value
   * would actually change, for the same reason setClass() below is conditional:
   * these live inside the tree the MutationObserver watches, and an
   * unconditional write on every pass would wake the observer, which would
   * schedule another pass, forever.
   */
  function setText(node, text) {
    if (node && node.textContent !== text) node.textContent = text;
  }

  function setAttr(node, name, value) {
    if (node && node.getAttribute(name) !== value) node.setAttribute(name, value);
  }

  /** The first element under `root` whose text matches, ignoring case and arrows. */
  function findByText(root, selector, text) {
    var nodes = (root || document).querySelectorAll(selector);
    var wanted = normalise(text);
    for (var i = 0; i < nodes.length; i++) {
      if (normalise(nodes[i].textContent) === wanted) return nodes[i];
    }
    return null;
  }

  // -------------------------------------------------------------------------
  // Stylesheet
  // -------------------------------------------------------------------------

  function ensureStyles() {
    if (!document.head || document.getElementById('cr-enhance-css')) return;
    var link = el('link');
    link.id = 'cr-enhance-css';
    link.rel = 'stylesheet';
    link.href = '/site-enhance.css';
    document.head.appendChild(link);
  }

  // -------------------------------------------------------------------------
  // Home page: the hero's status chips, the field size, and the gallery
  // -------------------------------------------------------------------------

  /** The hero exists on the home page and nowhere else. */
  function heroSection() {
    return document.querySelector('.hero');
  }

  function enhanceHero() {
    var hero = heroSection();
    if (!hero) return;

    var eyebrow = hero.querySelector('.eyebrow .tag');
    if (eyebrow) setText(eyebrow, HERO_EYEBROW);

    var status = hero.querySelector('.chip-live');
    if (!status) return;
    setText(status, FIELD_STATUS);

    // Everything else in that row is the "NEXT GAME" chip. Hidden rather than
    // removed, like the sample game rows: React owns it and puts back anything
    // deleted from under it on the next render.
    var chips = status.parentElement ? status.parentElement.querySelectorAll('.chip') : [];
    for (var i = 0; i < chips.length; i++) {
      setClass(chips[i], 'cr-hidden', chips[i] !== status);
    }
  }

  /**
   * The acreage on the Woodland field card.
   *
   * Idempotent by construction rather than by a guard: once the chip reads
   * FIELD_SIZE it no longer matches BUNDLE_FIELD_SIZE, so a re-render is what
   * gives this anything to do.
   */
  function fixFieldSize() {
    var chips = document.querySelectorAll('.fieldcard .chip');
    for (var i = 0; i < chips.length; i++) {
      if (normalise(chips[i].textContent) === BUNDLE_FIELD_SIZE) {
        setText(chips[i], FIELD_SIZE);
      }
    }
  }

  /**
   * The five game-mode cards, replaced by photographs of the field.
   *
   * The section is found through `.modecard`, which the Games page also uses for
   * its safety-brief cards -- so this runs only where the hero is, and the two
   * can never be confused. The cards themselves are hidden rather than removed,
   * which is also what keeps their grid findable on every re-render; the heading
   * and blurb around them are the bundle's own nodes and are rewritten in place.
   */
  function enhanceHomeGallery() {
    if (!heroSection()) return; // not the home page

    var card = document.querySelector('.modecard');
    if (!card) return;

    var grid = plainParent(card);
    var wrap = grid && grid.closest ? grid.closest('.wrap') : null;
    if (!grid || !wrap) return;

    setClass(grid, 'cr-hidden', true);
    setText(wrap.querySelector('.eyebrow .tag'), GALLERY_EYEBROW);
    setText(wrap.querySelector('h2.display'), GALLERY_HEADING);

    // The blurb sits beside the heading, in the flex row above the grid.
    var heading = wrap.querySelector('h2.display');
    var intro = heading && heading.parentElement ? heading.parentElement.querySelector('p') : null;
    setText(intro, GALLERY_INTRO);

    if (wrap.querySelector('.cr-gallery')) return;

    var gallery = el('div', 'cr-gallery');
    for (var i = 0; i < GALLERY.length; i++) {
      var cell = el('figure', 'cr-gallery-cell' + (GALLERY[i].wide ? ' cr-gallery-wide' : ''));
      var img = el('img');
      img.src = GALLERY[i].src;
      img.alt = GALLERY[i].alt;
      // Below the fold on every viewport, and seven full-width photos is real
      // weight to put in front of the first paint.
      img.loading = 'lazy';
      img.decoding = 'async';
      cell.appendChild(img);
      gallery.appendChild(cell);
    }
    wrap.appendChild(gallery);
  }

  // -------------------------------------------------------------------------
  // About page: the field's own photographs
  // -------------------------------------------------------------------------

  /**
   * Replaces the About page's "On the field" grid with a scrolling strip of the
   * photographs in ABOUT_GALLERY, and points the card beside the opening copy at
   * ABOUT_CARD.
   *
   * The grid is the only .gallgrid the bundle draws and it belongs to the About
   * page, which is what scopes this to it. It is hidden rather than emptied and
   * the strip is a node of ours appended beside it -- the same arrangement the
   * home page gallery is on, and for the same reason: React owns those cells and
   * puts back anything removed from under it, but it leaves a sibling alone.
   * Hiding rather than deleting is also what keeps the grid findable on every
   * pass, which is how the strip gets rebuilt if a re-render does drop it.
   *
   * The card is the bundle's own image and is written through setAttr(), which
   * writes only when the value would actually change -- an unconditional write
   * on every pass would wake the observer that scheduled this one.
   */
  function enhanceAboutPhotos() {
    var grid = document.querySelector('.gallgrid');
    if (!grid) return; // not the About page

    var cards = document.querySelectorAll('.fieldcard');
    for (var j = 0; j < cards.length; j++) {
      // The card beside the opening copy is the one .fieldcard with nothing over
      // its photograph -- the home page's are the same class with a .fc-body of
      // copy inside.
      if (cards[j].querySelector('.fc-body')) continue;
      setPhoto(cards[j].querySelector('img'), ABOUT_CARD);
    }

    setClass(grid, 'cr-hidden', true);

    var host = plainParent(grid);
    if (!host || host.querySelector('.cr-strip')) return;

    var track = el('div', 'cr-strip-track');
    // Scrollable regions need to be reachable and labelled for anyone not using
    // a mouse: this is what puts the strip in the tab order and lets the arrow
    // keys move it.
    track.tabIndex = 0;
    track.setAttribute('role', 'region');
    track.setAttribute('aria-label', 'Photos from Coyote Ridge game days');

    for (var i = 0; i < ABOUT_GALLERY.length; i++) {
      var photo = ABOUT_GALLERY[i];
      var cell = el('figure', 'cr-strip-cell' + (photo.portrait ? ' cr-strip-portrait' : ''));
      var img = el('img');
      img.src = photo.src;
      img.alt = photo.alt;
      // Only the first few cells are on screen at rest, and the rest of the
      // strip is real weight to put in front of the first paint. The card above
      // is not lazy for the same reason: it is the one image here that is not.
      img.loading = 'lazy';
      img.decoding = 'async';
      cell.appendChild(img);
      track.appendChild(cell);
    }

    var strip = el('div', 'cr-strip');
    strip.appendChild(track);
    strip.appendChild(stripArrow(-1));
    strip.appendChild(stripArrow(1));

    // Where the grid was, rather than at the end of the section: the heading and
    // the copy above it are the bundle's and stay put. The grid's own parent may
    // be one of the custom elements plainParent() skipped, in which case the
    // grid is not a child of `host` and the node to insert after is whichever
    // ancestor of it is -- insertBefore() throws on a reference node from
    // anywhere else.
    var anchor = grid;
    while (anchor.parentElement && anchor.parentElement !== host) anchor = anchor.parentElement;
    host.insertBefore(strip, anchor.nextSibling);
  }

  /**
   * One of the strip's two arrow buttons. `direction` is -1 for the one that
   * scrolls back and 1 for the one that scrolls on.
   *
   * No click handler here: what the bundle puts in the document is a *copy* of
   * the node handed to it, and cloning carries attributes but not listeners, so
   * one bound here would be on a node nobody ever clicks. The handler is on the
   * document instead -- the same arrangement, and for a near enough reason, as
   * the contact form's send button further down.
   *
   * The buttons are an addition for pointer users -- the strip scrolls by drag,
   * wheel and arrow key without them -- so a screen reader that has the region
   * itself is told to skip them.
   */
  function stripArrow(direction) {
    var button = el('button', 'cr-strip-arrow ' + (direction < 0 ? 'cr-strip-prev' : 'cr-strip-next'));
    button.type = 'button';
    button.setAttribute('aria-hidden', 'true');
    button.tabIndex = -1;
    button.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="' + (direction < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"></path></svg>';
    return button;
  }

  /**
   * Turns off whichever arrow cannot go anywhere, rather than leaving one to do
   * nothing when clicked.
   *
   * Called from apply() so the state is right from the first paint, and from the
   * document's scroll listener below for every position after that. The end of
   * the range comes a fraction short of scrollWidth - clientWidth on a
   * fractional device pixel ratio, hence the pixel of slack at either end.
   */
  function updateStripArrows(track) {
    var strip = track.parentElement;
    if (!strip) return;
    var prev = strip.querySelector('.cr-strip-prev');
    var next = strip.querySelector('.cr-strip-next');
    if (!prev || !next) return;
    setClass(prev, 'cr-strip-off', track.scrollLeft <= 1);
    setClass(next, 'cr-strip-off', track.scrollLeft >= track.scrollWidth - track.clientWidth - 1);
  }

  function updateAllStripArrows() {
    var tracks = document.querySelectorAll('.cr-strip-track');
    for (var i = 0; i < tracks.length; i++) updateStripArrows(tracks[i]);
  }

  /* Scroll does not bubble, so this listens in the capture phase, which is the
     one place a single listener sees it happen anywhere on the page. */
  document.addEventListener(
    'scroll',
    function (event) {
      var track = event.target;
      if (track && track.classList && track.classList.contains('cr-strip-track')) {
        updateStripArrows(track);
      }
    },
    true,
  );

  /* On the document for the same reason the arrows carry no handler of their
     own. Bubble phase, unlike the two capture listeners on this event: there is
     nothing of the bundle's to get in front of here, and site-hook.js matches
     buttons on their text, which these -- an icon and nothing else -- have none
     of. */
  document.addEventListener('click', function (event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;

    var target = event.target;
    var button = target && target.closest ? target.closest('.cr-strip-arrow') : null;
    if (!button || button.classList.contains('cr-strip-off')) return;

    var track = button.parentElement && button.parentElement.querySelector('.cr-strip-track');
    if (!track) return;

    // A page of the visible width less one cell keeps a photo on screen across
    // the jump, so it reads as the strip moving rather than as a cut to
    // somewhere else.
    var step = Math.max(track.clientWidth - STRIP_CELL_STEP, STRIP_CELL_STEP);
    var direction = button.classList.contains('cr-strip-prev') ? -1 : 1;
    track.scrollBy({ left: direction * step, behavior: 'smooth' });
  });

  function setPhoto(img, photo) {
    setAttr(img, 'src', photo.src);
    setAttr(img, 'alt', photo.alt);
  }

  // -------------------------------------------------------------------------
  // Contact page: map, directions, Instagram
  // -------------------------------------------------------------------------

  /**
   * The phone / email / game-days cells under the map.
   *
   * The export wrote a real-looking Coyote Ridge phone number and email into the
   * link *text* but left its own stand-ins in the `href`s -- so the page read
   * correctly and dialled a 612 number nobody at the field answers, and mailed
   * ironsight.gg. Tapping a phone number on a phone is the whole point of the
   * cell, which makes this the one piece of placeholder content here that was
   * doing damage rather than just looking wrong.
   */
  function fixContactDetails(info) {
    if (!info) return;

    var tel = info.querySelector('a[href^="tel:"]');
    setText(tel, FIELD_PHONE);
    setAttr(tel, 'href', FIELD_PHONE_HREF);

    var mail = info.querySelector('a[href^="mailto:"]');
    // Left uppercase: the cell is styled for it, and the text is the address.
    setText(mail, FIELD_EMAIL.toUpperCase());
    setAttr(mail, 'href', 'mailto:' + FIELD_EMAIL);

    // "Sat + Sun · 08:30-16:00" contradicts the hero's field status, which is
    // the schedule the field actually keeps.
    var label = findByText(info, '.label', 'Game days');
    if (label) setText(label.nextElementSibling, CONTACT_GAME_DAYS);
  }

  function enhanceContact() {
    var holder = document.querySelector('.mapph');
    if (!holder) return; // not the Contact page

    fixContactDetails(holder.nextElementSibling);

    if (!holder.querySelector('.cr-map')) {
      var slot = holder.querySelector('image-slot');
      if (slot) slot.style.display = 'none';

      var frame = el('iframe', 'cr-map');
      frame.src = MAP_EMBED_URL;
      frame.title = 'Map of Coyote Ridge Airsoft, ' + FIELD_ADDRESS;
      frame.loading = 'lazy';
      frame.referrerPolicy = 'no-referrer-when-downgrade';
      frame.setAttribute('allowfullscreen', '');
      holder.appendChild(frame);

      var tap = externalLink(MAP_LINK_URL, 'cr-map-tap');
      tap.setAttribute('aria-label', 'Open ' + FIELD_ADDRESS + ' in Google Maps');
      tap.appendChild(el('span', null, 'Open in Maps'));
      holder.appendChild(tap);
    }

    // The panel of phone / email / game-day cells directly under the map.
    var info = holder.nextElementSibling;
    if (!info || info.querySelector('.cr-social')) return;

    var cell = el('div', 'cr-contact-cell');
    cell.setAttribute('style', 'background:var(--panel);padding:22px;grid-column:1/-1');
    cell.appendChild(el('div', 'label', 'Follow us'));

    var row = el('div', 'cr-social');

    var ig = externalLink(INSTAGRAM_URL, 'btn cr-social-btn');
    ig.innerHTML = INSTAGRAM_SVG;
    ig.appendChild(document.createTextNode('Instagram ' + INSTAGRAM_HANDLE));
    row.appendChild(ig);

    // Peer of the Instagram button, not a lesser version of it: both are the
    // field's community, and the Discord is where a game day is actually
    // organised. The ghost treatment stays on "Get directions", which is the
    // one thing in this row that is not somewhere to go and talk to people.
    var discord = externalLink(DISCORD_URL, 'btn cr-social-btn');
    discord.innerHTML = DISCORD_SVG;
    discord.appendChild(document.createTextNode('Join the Discord'));
    row.appendChild(discord);

    var directions = externalLink(MAP_LINK_URL, 'btn btn-ghost');
    directions.textContent = 'Get directions →';
    row.appendChild(directions);

    cell.appendChild(row);
    info.appendChild(cell);
  }

  // -------------------------------------------------------------------------
  // Contact page: the "Send a message" form
  // -------------------------------------------------------------------------

  /**
   * The bundle ships this form as decoration. Its button is bound to
   *
   *     sendMsg:()=>this.setState({msgSent:true})
   *
   * which flips the label to "Message sent ✓" and does nothing else -- no
   * request, no recipient. The three inputs are not bound to any state either,
   * so what a visitor typed was read by nobody and went nowhere.
   *
   * The panel is left where it is and its click intercepted in the capture
   * phase, the way site-hook.js intercepts the bundle's mock booking buttons.
   * The values are read straight off the DOM nodes, which works precisely
   * because the bundle ignores them: nothing re-renders over what was typed.
   */
  var CONTACT_ENDPOINT = '/api/contact';
  var MESSAGE_PANEL_FLAG = 'data-cr-message-form';
  var MESSAGE_TAG = '// send a message';

  function messagePanel() {
    var tags = document.querySelectorAll('.panel .tag');
    for (var i = 0; i < tags.length; i++) {
      if (normalise(tags[i].textContent) === MESSAGE_TAG) {
        return tags[i].closest('.panel');
      }
    }
    return null;
  }

  /** The panel's parts, re-read each time: React may have rebuilt all of them. */
  function messageFields(panel) {
    var inputs = panel.querySelectorAll('input.input');
    return {
      name: inputs[0] || null,
      email: inputs[1] || null,
      message: panel.querySelector('textarea.input'),
      button: panel.querySelector('button'),
      honeypot: panel.querySelector('.cr-hp'),
      status: panel.querySelector('.cr-msg-status'),
    };
  }

  /**
   * `kind` is 'ok', 'invalid' for something the sender can fix themselves, or
   * 'error' for a failure on our side -- which also offers the mailto: address,
   * because that route works even when this one does not.
   */
  function setMessageStatus(fields, text, kind) {
    var node = fields.status;
    if (!node) return;

    node.textContent = text || '';
    setClass(node, 'cr-msg-error', kind === 'invalid' || kind === 'error');
    setClass(node, 'cr-hidden', !text);

    if (kind === 'error') {
      node.appendChild(document.createTextNode(' You can also email us at '));
      var mail = el('a', null, FIELD_EMAIL);
      mail.href = 'mailto:' + FIELD_EMAIL;
      node.appendChild(mail);
      node.appendChild(document.createTextNode('.'));
    }
  }

  /** Matches the server's deliberately permissive check in src/validate.ts. */
  function looksLikeEmail(value) {
    return /^[^\s@,;]+@[^\s@,;.]+(\.[^\s@,;.]+)+$/.test(value);
  }

  function readValue(node) {
    return node && node.value ? node.value.trim() : '';
  }

  function sendMessage(panel) {
    var fields = messageFields(panel);
    if (!fields.button || fields.button.disabled) return;

    var payload = {
      name: readValue(fields.name),
      email: readValue(fields.email),
      message: readValue(fields.message),
      company: fields.honeypot ? fields.honeypot.value : '',
    };

    if (!payload.name || !payload.email || !payload.message) {
      setMessageStatus(fields, 'Please fill in your name, email and message.', 'invalid');
      return;
    }
    if (!looksLikeEmail(payload.email)) {
      setMessageStatus(fields, 'That does not look like an email address.', 'invalid');
      return;
    }

    var label = fields.button.textContent;
    fields.button.disabled = true;
    fields.button.textContent = 'Sending…';
    setMessageStatus(fields, '');

    fetch(CONTACT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return {};
          })
          .then(function (body) {
            if (!res.ok) {
              throw new Error((body.error && body.error.message) || 'Your message was not sent.');
            }
          });
      })
      .then(function () {
        fields.button.textContent = 'Message sent ✓';
        if (fields.name) fields.name.value = '';
        if (fields.email) fields.email.value = '';
        if (fields.message) fields.message.value = '';
        // No em dash: rewriteEmDashes() would turn it into this anyway.
        setMessageStatus(fields, 'Thanks, we will reply to ' + payload.email + '.', 'ok');
      })
      .catch(function (err) {
        // Left enabled and refilled: the message is still in the boxes, so the
        // sender can just press the button again.
        fields.button.disabled = false;
        fields.button.textContent = label;
        setMessageStatus(fields, (err && err.message) || 'Your message was not sent.', 'error');
      });
  }

  function enhanceMessageForm() {
    var panel = messagePanel();
    if (!panel || panel.hasAttribute(MESSAGE_PANEL_FLAG)) return;

    var fields = messageFields(panel);
    // If the bundle's markup ever moves, leave the panel exactly as it was
    // rather than half-wiring it.
    if (!fields.button || !fields.message || !fields.name || !fields.email) return;

    panel.setAttribute(MESSAGE_PANEL_FLAG, '1');

    // Hidden from people, filled in by anything that fills in every input it
    // finds. POST /api/contact drops any message that arrives with it set.
    var honeypot = el('input', 'cr-hp');
    honeypot.type = 'text';
    honeypot.name = 'company';
    honeypot.tabIndex = -1;
    honeypot.setAttribute('autocomplete', 'off');
    honeypot.setAttribute('aria-hidden', 'true');
    panel.appendChild(honeypot);

    var status = el('div', 'cr-msg-status cr-hidden');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    panel.appendChild(status);
  }

  // -------------------------------------------------------------------------
  // Games page: the waiver every player has to sign
  // -------------------------------------------------------------------------

  function gamesHeading() {
    var headings = document.querySelectorAll('h1.display');
    for (var i = 0; i < headings.length; i++) {
      if (normalise(headings[i].textContent) === 'upcoming games') return headings[i];
    }
    return null;
  }

  function enhanceGames() {
    var heading = gamesHeading();
    if (!heading) return; // not the Games page

    var wrap = heading.closest ? heading.closest('.wrap') : heading.parentElement;
    if (!wrap || wrap.querySelector('.cr-waiver-cta')) return;

    var band = el('div', 'cr-waiver-cta corner');

    var copy = el('div');
    copy.appendChild(el('div', 'tag tag-o', '// Required before you play'));
    copy.appendChild(el('h3', 'cond', 'Every player signs the liability waiver'));
    copy.appendChild(
      el(
        'p',
        null,
        'Sign it here before you arrive. It takes two minutes and covers you for a ' +
          'year of game days. Players under 18 need a parent or legal guardian to sign. ' +
          'No signed waiver, no check-in.',
      ),
    );
    band.appendChild(copy);

    var button = externalLink(WAIVER_URL, 'btn');
    button.textContent = 'Sign the liability waiver →';
    band.appendChild(button);

    wrap.appendChild(band);
  }

  // -------------------------------------------------------------------------
  // The schedule: real game days in place of the export's samples
  // -------------------------------------------------------------------------

  function eventRow(game) {
    var row = el('div', 'cr-event');

    var date = el('div', 'gdate');
    date.appendChild(el('div', 'tag', game.mon));
    date.appendChild(el('div', 'gday', game.dd));
    date.appendChild(el('div', 'tag', game.day));
    row.appendChild(date);

    var body = el('div');
    var chips = el('div', 'cr-chips');
    chips.appendChild(el('span', 'chip chip-o', game.time));
    chips.appendChild(el('span', 'chip', 'Everyone welcome'));
    var extra = game.chips || [];
    for (var c = 0; c < extra.length; c++) {
      chips.appendChild(el('span', 'chip', extra[c]));
    }
    body.appendChild(chips);
    body.appendChild(el('h3', 'cond cr-event-title', game.title));
    var steps = game.schedule || [];
    if (steps.length) {
      var list = el('dl', 'cr-run');
      for (var s = 0; s < steps.length; s++) {
        list.appendChild(el('dt', null, steps[s].time));
        list.appendChild(el('dd', null, steps[s].label));
      }
      body.appendChild(list);
    }
    row.appendChild(body);

    var price = el('div', 'cr-price');
    var prices = game.pricing || PRICING;
    for (var i = 0; i < prices.length; i++) {
      price.appendChild(el('div', 'tag', prices[i].value + ' ' + prices[i].label));
    }
    row.appendChild(price);

    var book = externalLink(game.url, 'btn cr-book');
    book.textContent = 'Book →';
    book.setAttribute('aria-label', 'Book ' + game.title + ' on ' + game.mon + ' ' + game.dd);
    row.appendChild(book);

    return row;
  }

  /** Shown in place of the game days when EVENTS is empty. */
  function noEventsRow() {
    var row = el('div', 'cr-event cr-event-empty');
    row.appendChild(el('h3', 'cond cr-event-title', NO_EVENTS_TEXT));
    // A button: the Schedule page is opened by the click handler further down.
    var open = el('button', 'btn cr-open-season', NO_EVENTS_BUTTON);
    open.type = 'button';
    row.appendChild(open);
    return row;
  }

  /**
   * The nearest ancestor that is a plain element rather than one of the
   * bundle's own tags.
   *
   * This matters more than it looks. Before the runtime reads the page, a
   * `.gamerow`'s parent is the `<sc-for>` that repeats it -- appending there
   * would put our rows *inside* the repeat, and they would come back rendered
   * once per sample game. After the runtime has rendered, the same row's parent
   * is the plain container. Skipping custom elements (the ones with a dash in
   * the tag name) resolves to that same container either way, which is what
   * makes the idempotency check below hold.
   */
  function plainParent(node) {
    var parent = node.parentElement;
    while (parent && (parent.tagName || '').indexOf('-') !== -1) parent = parent.parentElement;
    return parent;
  }

  /**
   * Both the home page's "This weekend" list and the Games page schedule are
   * built from the same `.gamerow` markup, so both are found the same way: the
   * bundle's rows are hidden by the stylesheet rather than removed -- they stay
   * queryable, which is what makes their container findable on every re-render.
   */
  function enhanceSchedules() {
    var rows = document.querySelectorAll('.gamerow');
    var seen = [];

    for (var i = 0; i < rows.length; i++) {
      var container = plainParent(rows[i]);
      if (!container || seen.indexOf(container) !== -1) continue;
      seen.push(container);
      if (container.querySelector('.cr-event')) continue;

      if (!EVENTS.length) {
        container.appendChild(noEventsRow());
        continue;
      }
      for (var j = 0; j < EVENTS.length; j++) {
        container.appendChild(eventRow(EVENTS[j]));
      }
    }
  }

  /** The filter tabs and "N games listed" count, which filtered sample data. */
  function hideScheduleFilters() {
    var tabs = document.querySelector('.tabs');
    if (tabs && tabs.parentElement) tabs.parentElement.classList.add('cr-hidden');
  }

  function enhanceGamesPage() {
    var heading = gamesHeading();
    if (!heading) return; // not the Games page

    var wrap = heading.closest ? heading.closest('.wrap') : heading.parentElement;
    if (!wrap) return;

    // "Spots update live as bookings come in" stopped being true when the
    // player counts went.
    var intro = wrap.querySelector('p');
    if (intro && intro.textContent !== SCHEDULE_INTRO) intro.textContent = SCHEDULE_INTRO;

    if (!wrap.querySelector('.cr-features')) {
      var features = el('div', 'cr-features');
      for (var i = 0; i < FEATURES.length; i++) {
        features.appendChild(el('span', 'chip', FEATURES[i]));
      }
      wrap.appendChild(features);
      wrap.appendChild(el('p', 'cr-disclaimer', SCHEDULE_DISCLAIMER));
    }

    hideScheduleFilters();
  }

  // -------------------------------------------------------------------------
  // The Private Parties page, where the Book page was
  // -------------------------------------------------------------------------

  /**
   * The nav and footer items that opened the Book page, relabelled. Their
   * handler is the bundle's own and still opens that page, which is now the
   * party page; see PARTY_NAV_LABEL for why the label has to change too.
   */
  function renameBookLinks() {
    var links = document.querySelectorAll('.navlinks .nav-link, .footlink');
    for (var i = 0; i < links.length; i++) {
      if (normalise(links[i].textContent) === BUNDLE_BOOK_LABEL) {
        setText(links[i], PARTY_NAV_LABEL);
      }
    }
  }

  /**
   * The page's h1, matched on either heading: the bundle's, on a page that has
   * just rendered, or ours, on one this has already rewritten.
   */
  function partyHeading() {
    var headings = document.querySelectorAll('h1.display');
    for (var i = 0; i < headings.length; i++) {
      var text = normalise(headings[i].textContent);
      if (text === BUNDLE_BOOK_HEADING || text === normalise(PARTY_HEADING)) return headings[i];
    }
    return null;
  }

  function eyebrow(text) {
    var row = el('div', 'eyebrow');
    row.appendChild(el('span', 'dot'));
    row.appendChild(el('span', 'tag tag-o', text));
    return row;
  }

  function bulletList(items, className) {
    var list = el('ul', className);
    for (var i = 0; i < items.length; i++) list.appendChild(el('li', null, items[i]));
    return list;
  }

  function partyPackageCard(pkg) {
    var card = el('div', 'panel corner cr-party-pkg');
    card.appendChild(el('div', 'tag', pkg.name));
    card.appendChild(el('div', 'display cr-party-price', pkg.price));
    card.appendChild(bulletList(pkg.lines, 'cr-party-list'));
    return card;
  }

  function partyPolicy(policy) {
    var panel = el('div', 'panel cr-party-policy');
    panel.appendChild(el('h3', 'cond', policy.title));
    for (var i = 0; i < policy.paras.length; i++) {
      panel.appendChild(el('p', null, policy.paras[i]));
      if (i === 0 && policy.list) panel.appendChild(bulletList(policy.list, 'cr-party-list'));
    }
    if (policy.link) {
      var link = externalLink(policy.link.href, 'link-u cr-party-link');
      link.textContent = policy.link.label;
      panel.appendChild(link);
    }
    return panel;
  }

  function partySection() {
    var section = el('div', 'sec cr-party');
    var wrap = el('div', 'wrap');

    wrap.appendChild(eyebrow('01 / Packages'));
    wrap.appendChild(el('h2', 'display cr-party-h2', 'Pick your session'));

    var packages = el('div', 'cr-party-pkgs');
    for (var i = 0; i < PARTY_PACKAGES.length; i++) {
      packages.appendChild(partyPackageCard(PARTY_PACKAGES[i]));
    }
    wrap.appendChild(packages);

    var includes = el('div', 'panel cr-party-includes');
    includes.appendChild(el('div', 'tag tag-o', 'Both packages include'));
    includes.appendChild(bulletList(PARTY_INCLUDES, 'cr-party-list'));
    wrap.appendChild(includes);

    wrap.appendChild(bulletList(PARTY_PACKAGE_NOTES, 'cr-party-notes'));

    var cta = el('div', 'cr-waiver-cta cr-party-cta corner');
    var copy = el('div');
    copy.appendChild(el('div', 'tag tag-o', '// Booking request'));
    copy.appendChild(el('h3', 'cond', 'Request a Private Party'));
    copy.appendChild(
      el(
        'p',
        null,
        'We confirm the date, gear availability and your final quote before ' +
          'collecting any payment. Please include:',
      ),
    );
    copy.appendChild(bulletList(PARTY_REQUEST_ITEMS, 'cr-party-list'));
    cta.appendChild(copy);
    var button = externalLink(PARTY_FORM_URL, 'btn');
    button.textContent = 'Request a Private Party →';
    cta.appendChild(button);
    wrap.appendChild(cta);

    wrap.appendChild(eyebrow('02 / Before you book'));
    wrap.appendChild(el('h2', 'display cr-party-h2', 'Booking details'));

    var policies = el('div', 'cr-party-policies');
    for (var j = 0; j < PARTY_POLICIES.length; j++) {
      policies.appendChild(partyPolicy(PARTY_POLICIES[j]));
    }
    wrap.appendChild(policies);

    section.appendChild(wrap);
    return section;
  }

  /**
   * Rewrites the Book page's header and puts the party page under it.
   *
   * The bundle's booking form and its confirmation screen are each a `.sec`
   * under the header. Both are hidden rather than removed, the same as every
   * other node of the bundle's taken off the page here, and ours is appended
   * beside them.
   */
  function enhancePartyPage() {
    var heading = partyHeading();
    var header = heading && heading.closest ? heading.closest('.wrap') : null;
    var page = header && header.parentElement ? plainParent(header.parentElement) : null;
    if (!page) return; // not the party page

    setText(header.querySelector('.eyebrow .tag'), PARTY_EYEBROW);
    setText(heading, PARTY_HEADING);
    // No intro under the heading. Hidden rather than emptied, like the rest of
    // the bundle's nodes here; left alone, it is the Book page's own copy.
    var intro = header.querySelector('p');
    if (intro) setClass(intro, 'cr-hidden', true);

    var sections = page.querySelectorAll('.sec');
    for (var i = 0; i < sections.length; i++) {
      if (!sections[i].classList.contains('cr-party')) setClass(sections[i], 'cr-hidden', true);
    }

    if (!page.querySelector('.cr-party')) page.appendChild(partySection());
  }

  // -------------------------------------------------------------------------
  // The Schedule page: a page the bundle never had
  // -------------------------------------------------------------------------

  /*
   * The bundle's pages are React state, not URLs, and it has no slot for a page
   * it was not built with. So this one lives beside them: a nav button of ours
   * in the bundle's nav bar, and a page of ours as a sibling of the bundle's
   * own, between `.nav` and `.footer`. While it is showing, `cr-season-on` on
   * <html> hides the bundle's page (see site-enhance.css) and nothing in React
   * changes, which is why any of the bundle's own navigation -- a nav item, the
   * brand, a footer link, the Reserve button -- only has to drop that class for
   * its page to be back, even the page that was already current underneath.
   *
   * `#schedule` in the address bar opens it directly, so the page can be
   * linked to; it is kept in step with replaceState rather than new history
   * entries, the same as the bundle's own pages, which leave none.
   */
  var seasonOn = window.location.hash === SEASON_HASH;

  function showSeason(on) {
    seasonOn = on;
    var url = window.location.pathname + window.location.search + (on ? SEASON_HASH : '');
    if (window.location.hash !== (on ? SEASON_HASH : '')) {
      window.history.replaceState(window.history.state, '', url);
    }
    if (on) window.scrollTo(0, 0);
    schedule();
  }

  function seasonPrices(date) {
    if (date.pricing) return date.pricing;
    var prices = [];
    for (var i = 0; i < PRICING.length; i++) {
      var label = PRICING[i].label;
      if (i === 0 && date.earlyBy) label += ' by ' + date.earlyBy;
      prices.push({ label: label, value: PRICING[i].value });
    }
    return prices;
  }

  function seasonRow(date) {
    var row = el('div', 'cr-event cr-season-row' + (date.highlight ? ' cr-season-hl' : ''));

    var when = el('div', 'gdate');
    when.appendChild(el('div', 'tag', date.mon));
    when.appendChild(el('div', 'gday', date.dd));
    when.appendChild(el('div', 'tag', date.day));
    row.appendChild(when);

    var body = el('div');
    if (date.time || date.chips) {
      var chips = el('div', 'cr-chips');
      if (date.time) chips.appendChild(el('span', 'chip chip-o', date.time));
      var extra = date.chips || [];
      for (var c = 0; c < extra.length; c++) chips.appendChild(el('span', 'chip', extra[c]));
      body.appendChild(chips);
    }
    body.appendChild(el('h3', 'cond cr-event-title', date.title));
    if (date.note) body.appendChild(el('div', 'tag cr-season-note', date.note));
    var steps = date.schedule || [];
    if (steps.length) {
      var list = el('dl', 'cr-run');
      for (var s = 0; s < steps.length; s++) {
        list.appendChild(el('dt', null, steps[s].time));
        list.appendChild(el('dd', null, steps[s].label));
      }
      body.appendChild(list);
    }
    row.appendChild(body);

    var price = el('div', 'cr-price');
    var prices = seasonPrices(date);
    for (var i = 0; i < prices.length; i++) {
      price.appendChild(el('div', 'tag', prices[i].value + ' ' + prices[i].label));
    }
    row.appendChild(price);

    var book = externalLink(date.url, 'btn cr-book');
    book.textContent = 'Book now →';
    book.setAttribute('aria-label', 'Book ' + date.title + ' on ' + date.mon + ' ' + date.dd);
    row.appendChild(book);

    return row;
  }

  function seasonPage() {
    var page = el('div', 'cr-season');

    var head = el('div', 'corner cr-season-head');
    var headWrap = el('div', 'wrap');
    headWrap.appendChild(eyebrow(SEASON_EYEBROW));
    headWrap.appendChild(el('h1', 'display cr-season-h1', SEASON_HEADING));
    headWrap.appendChild(el('p', 'cr-season-intro', SEASON_INTRO));
    head.appendChild(headWrap);
    page.appendChild(head);

    var section = el('div', 'sec');
    var wrap = el('div', 'wrap');
    var list = el('div', 'cr-season-list');
    for (var i = 0; i < SEASON_DATES.length; i++) list.appendChild(seasonRow(SEASON_DATES[i]));
    wrap.appendChild(list);
    wrap.appendChild(el('p', 'cr-disclaimer', SCHEDULE_DISCLAIMER));

    // With no game days in EVENTS, the Games page has nothing to show but a
    // note pointing back here, so the button to it goes.
    if (EVENTS.length) {
      var cta = el('div', 'cr-waiver-cta corner cr-season-cta');
      var copy = el('div');
      copy.appendChild(el('div', 'tag tag-o', '// Event details & sign-ups'));
      copy.appendChild(el('h3', 'cond', 'Ready to play?'));
      cta.appendChild(copy);
      // A button, not a link: the Games page is React state, reached by
      // clicking its nav item (see the click handler below).
      var games = el('button', 'btn cr-season-games', 'See upcoming games →');
      games.type = 'button';
      cta.appendChild(games);
      wrap.appendChild(cta);
    }

    section.appendChild(wrap);
    page.appendChild(section);
    return page;
  }

  function enhanceSchedulePage() {
    setClass(document.documentElement, 'cr-season-on', seasonOn);

    var links = document.querySelector('.navlinks');
    if (links) {
      var item = links.querySelector('.cr-nav-season');
      if (!item) {
        item = el('button', 'nav-link cr-nav-season', SEASON_NAV_LABEL);
        item.type = 'button';
        // By text over every button, not .nav-link: on the first pass the
        // bundle's buttons can still carry their template class ("{{ nGames }}").
        var games = findByText(links, 'button', 'games');
        links.insertBefore(item, games ? games.nextSibling : null);
      }
      setClass(item, 'on', seasonOn);
    }

    // Only once the runtime has rendered: before that, `.nav` sits in the
    // `<x-dc>` template, and a page put there would be swept into it.
    var nav = document.querySelector('.nav');
    var host = nav ? nav.parentElement : null;
    if (!host || (host.tagName || '').indexOf('-') !== -1) return;
    for (var i = 0; i < host.children.length; i++) {
      if (host.children[i].classList.contains('cr-season')) return;
    }
    host.insertBefore(seasonPage(), nav.nextSibling);
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    if (target.closest('.cr-nav-season, .cr-open-season')) {
      event.preventDefault();
      showSeason(true);
      return;
    }

    if (target.closest('.cr-season-games')) {
      event.preventDefault();
      showSeason(false);
      activateNav('Games');
      return;
    }

    if (seasonOn && target.closest('.navlinks .nav-link, .navrow .brand, .navrow > .btn, .footlink')) {
      showSeason(false);
    }
  });

  window.addEventListener('hashchange', function () {
    showSeason(window.location.hash === SEASON_HASH);
  });

  // -------------------------------------------------------------------------
  // Taken off the site: the safety brief, and four FAQ entries
  // -------------------------------------------------------------------------

  /**
   * Adds or removes a class only when it would actually change, because these
   * elements are inside the tree the MutationObserver watches: a class written
   * unconditionally on every pass would wake the observer, which would schedule
   * another pass, forever.
   */
  function setClass(node, name, wanted) {
    if (node.classList.contains(name) === wanted) return;
    if (wanted) node.classList.add(name);
    else node.classList.remove(name);
  }

  /**
   * The "Safety brief" section under the Games page schedule: six rule cards,
   * "Field rules · non-negotiable" over them.
   *
   * The Rules page keeps the field's real rules, dated and in full, and these
   * cards were a six-card paraphrase of them sitting one click away -- two
   * places saying the same thing, only one of which is maintained.
   *
   * Found by its heading rather than by position, so a section reordered in the
   * bundle does not take a different one with it, and hidden along with the
   * `.hz-line` above it, which would otherwise be left ruling off nothing.
   */
  function hideSafetyBrief() {
    var headings = document.querySelectorAll('h2.display');

    for (var i = 0; i < headings.length; i++) {
      if (normalise(headings[i].textContent) !== 'safety brief') continue;

      var section = headings[i].closest ? headings[i].closest('.sec') : null;
      if (!section) continue;
      setClass(section, 'cr-hidden', true);

      var divider = section.previousElementSibling;
      if (divider && divider.classList.contains('hz-line')) {
        setClass(divider, 'cr-hidden', true);
      }
    }
  }

  function faqAnswer(question) {
    for (var i = 0; i < FAQ_ANSWERS.length; i++) {
      if (FAQ_ANSWERS[i][0] === question) return FAQ_ANSWERS[i][1];
    }
    return null;
  }

  function hideRemovedFaqs() {
    var items = document.querySelectorAll('.faqitem');
    var firstVisible = null;

    for (var i = 0; i < items.length; i++) {
      var question = items[i].querySelector('h3');
      var asked = question ? normalise(question.textContent) : '';
      var hide = !!question && HIDDEN_FAQ_QUESTIONS.indexOf(asked) !== -1;

      setClass(items[i], 'cr-hidden', hide);
      if (!hide) {
        var answer = faqAnswer(asked);
        if (answer) setText(items[i].querySelector('p'), answer);
        if (!firstVisible) firstVisible = items[i];
      }
    }

    // The stack's top border belongs to :first-child, which may now be hidden.
    for (var j = 0; j < items.length; j++) {
      setClass(items[j], 'cr-faq-top', items[j] === firstVisible);
    }
  }

  // -------------------------------------------------------------------------
  // Footer
  // -------------------------------------------------------------------------

  /**
   * Three things, all of them the export's stand-ins:
   *
   *   - the "Play" column, three plain spans naming services sold as one thing
   *   - "Field HQ", a Timberline Rd address in a Sector 7 that does not exist,
   *     over the same unanswered 612 number the Contact page linked
   *   - "© 2026 Ironsight Airsoft — placeholder content", which named a
   *     different operator and then said so
   *
   * Found by their own text rather than by position, so a column reordered in
   * the bundle does not silently start rewriting the wrong one.
   */
  function enhanceFooter() {
    var footer = document.querySelector('.footer');
    if (!footer) return;

    var links = footer.querySelectorAll('.footlink');
    for (var i = 0; i < links.length; i++) {
      if (HIDDEN_FOOTER_LINKS.indexOf(normalise(links[i].textContent)) === -1) continue;
      var column = links[i].parentElement;
      if (!column) continue;
      setClass(column, 'cr-hidden', true);
      // .fgrid is four fixed tracks, so hiding a column would leave the last one
      // empty and pull Field HQ into the narrow slot meant for a link list.
      if (column.parentElement) setClass(column.parentElement, 'cr-footer-3col', true);
    }

    var hq = findByText(footer, '.tag', 'Field HQ');
    if (hq && hq.parentElement) {
      // One line rather than the export's two: the street address and the city
      // are the address, and "Open Sat + Sun" was the second line's other half.
      setText(hq.parentElement.querySelector('p'), FIELD_ADDRESS);

      var tel = hq.parentElement.querySelector('a[href^="tel:"]');
      setText(tel, FIELD_PHONE);
      setAttr(tel, 'href', FIELD_PHONE_HREF);
    }

    var tags = footer.querySelectorAll('.tag');
    for (var j = 0; j < tags.length; j++) {
      if (tags[j].textContent.indexOf('©') !== -1) setText(tags[j], FOOTER_LEGAL);
    }
  }

  // -------------------------------------------------------------------------
  // Em dashes
  // -------------------------------------------------------------------------

  /**
   * Walks the rendered page and takes every em dash out of it.
   *
   * A table lookup first, so the sentences that matter are rewritten rather than
   * patched; anything the table does not name falls back to a mechanical fix,
   * which is what makes the guarantee "no em dashes on the page" rather than "no
   * em dashes we thought of". A dash between spaces becomes a comma, since that
   * is what it nearly always stands in for; a bare one becomes a hyphen.
   *
   * SCRIPT and STYLE are skipped, and not only for tidiness: the bundle ships
   * its component source in an inline `<script type="text/x-dc">`, em dashes and
   * all, and rewriting that would edit the source of the very tree being
   * rendered.
   *
   * Runs last in apply(), after the passes that replace whole sentences of the
   * bundle's copy, so it sees the final text rather than the text on its way
   * there.
   */
  function rewriteEmDashes() {
    if (!document.body) return;

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var tag = node.parentNode ? node.parentNode.nodeName : '';
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') {
          return NodeFilter.FILTER_REJECT;
        }
        return node.nodeValue.indexOf(EM_DASH) === -1
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT;
      },
    });

    var node;
    while ((node = walker.nextNode())) {
      var trimmed = node.nodeValue.trim();
      var replacement = null;

      for (var i = 0; i < BUNDLE_REWRITES.length; i++) {
        if (BUNDLE_REWRITES[i][0] === trimmed) {
          replacement = BUNDLE_REWRITES[i][1];
          break;
        }
      }

      // The fallback works on the raw value rather than the trimmed one, so a
      // node that is only part of a sentence keeps the spacing that joins it to
      // the rest. Table entries replace the node whole, trim included.
      if (replacement === null) {
        replacement = node.nodeValue
          .split(' ' + EM_DASH + ' ')
          .join(', ')
          .split(EM_DASH)
          .join('-');
      }

      // Conditional, like every other write onto the bundle's own nodes: this
      // one runs inside the tree the MutationObserver watches.
      if (node.nodeValue !== replacement) node.nodeValue = replacement;
    }
  }

  // -------------------------------------------------------------------------
  // Mobile navigation
  // -------------------------------------------------------------------------

  /* The bundle's nav buttons drive React state rather than URLs, so a menu item
     cannot be a link -- it finds the real button by its label and clicks it.
     Looked up at click time because a re-render may have replaced the node the
     menu was built from. */
  function activateNav(label) {
    var links = document.querySelectorAll('.navlinks .nav-link');
    for (var i = 0; i < links.length; i++) {
      if (normalise(links[i].textContent) === normalise(label)) {
        links[i].click();
        window.scrollTo(0, 0);
        return;
      }
    }
  }

  function menuIsOpen() {
    return document.querySelector('.cr-menu') !== null;
  }

  function closeMenu() {
    var open = document.querySelectorAll('.cr-menu, .cr-menu-backdrop');
    for (var i = 0; i < open.length; i++) open[i].remove();
    document.documentElement.style.removeProperty('overflow');

    var button = document.querySelector('.cr-menu-btn');
    if (button) button.setAttribute('aria-expanded', 'false');
  }

  function menuItem(label, isCurrent) {
    var item = el('button', 'cr-menu-item' + (isCurrent ? ' on' : ''), label);
    item.type = 'button';
    item.setAttribute('data-cr-nav', label);
    return item;
  }

  function menuLink(label, href, className) {
    var item = externalLink(href, 'cr-menu-item ' + (className || ''));
    item.textContent = label;
    return item;
  }

  function openMenu() {
    closeMenu();

    var panel = el('nav', 'cr-menu');
    panel.setAttribute('aria-label', 'Site');

    var head = el('div', 'cr-menu-head');
    head.appendChild(el('div', 'tag tag-o', 'Menu'));
    var close = el('button', 'cr-menu-close', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close menu');
    head.appendChild(close);
    panel.appendChild(head);

    // Mirrors whatever the bundle currently has in its (hidden) nav bar.
    var links = document.querySelectorAll('.navlinks .nav-link');
    // While the Schedule page shows, the bundle's own item for the page under
    // it still carries .on; ours is the current one.
    for (var i = 0; i < links.length; i++) {
      var isOurs = links[i].classList.contains('cr-nav-season');
      var current = seasonOn ? isOurs : links[i].classList.contains('on') && !isOurs;
      panel.appendChild(menuItem(links[i].textContent, current));
    }

    panel.appendChild(menuLink('Sign liability waiver', WAIVER_URL, 'cr-menu-cta'));
    panel.appendChild(menuLink('Instagram ' + INSTAGRAM_HANDLE, INSTAGRAM_URL));

    document.body.appendChild(el('div', 'cr-menu-backdrop'));
    document.body.appendChild(panel);
    document.documentElement.style.overflow = 'hidden';

    var button = document.querySelector('.cr-menu-btn');
    if (button) button.setAttribute('aria-expanded', 'true');
    close.focus();
  }

  // -------------------------------------------------------------------------
  // The brand marks
  // -------------------------------------------------------------------------

  /**
   * Whether LOGO_SRC actually exists, decided once by loading it off-document.
   *
   * The check is what makes the swap safe to ship: the export's "CR" tiles stay
   * put until the badge is known to load, so the page can never show a broken
   * image. It is deliberately not an `onerror` on the element in the page --
   * nothing here binds listeners to nodes the bundle may clone (see the top of
   * the file), and an `Image` that is never appended is not one of those nodes.
   */
  var logoReady = false;

  (function loadLogo() {
    var probe = new Image();
    probe.onload = function () {
      logoReady = true;
      schedule(); // hoisted; by the time this fires, apply() has run at least once
    };
    probe.src = LOGO_SRC;
  })();

  /**
   * Puts the badge in the nav and the footer, in place of the "CR" tiles the
   * export drew with a background colour and a clip path (both dropped by
   * .cr-brand-mark).
   *
   * Both marks are the same 40px tile in the bundle, so they are swapped by one
   * selector and sized apart in CSS: the nav's is capped by the 74px row, the
   * footer's is not.
   *
   * The image is decorative -- `.brandtx` beside it says "Coyote Ridge" to a
   * screen reader already -- so its alt is empty rather than a second copy of
   * the name.
   */
  function enhanceBrandMark() {
    if (!logoReady) return;

    var marks = document.querySelectorAll('.navrow .brand .mark, .footer .brand .mark');

    for (var i = 0; i < marks.length; i++) {
      var mark = marks[i];
      if (mark.querySelector('.cr-brand-logo')) continue;

      var logo = el('img', 'cr-brand-logo');
      logo.src = LOGO_SRC;
      logo.alt = '';
      mark.textContent = '';
      mark.appendChild(logo);
      setClass(mark, 'cr-brand-mark', true);
    }
  }

  function enhanceNav() {
    var row = document.querySelector('.navrow');
    if (!row || row.querySelector('.cr-menu-btn')) return;

    var button = el('button', 'cr-menu-btn');
    button.type = 'button';
    button.setAttribute('aria-label', 'Open menu');
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = '<span></span><span></span><span></span>';
    row.appendChild(button);
  }

  // Delegated, for the reason given at the top of the file: the elements these
  // act on may be clones the bundle rendered, not the ones created above.
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    if (target.closest('.cr-menu-btn')) {
      event.preventDefault();
      if (menuIsOpen()) closeMenu();
      else openMenu();
      return;
    }

    if (target.closest('.cr-menu-close') || target.closest('.cr-menu-backdrop')) {
      event.preventDefault();
      closeMenu();
      return;
    }

    var item = target.closest('.cr-menu-item');
    if (!item) return;

    // Plain links close the menu and are then left to navigate on their own.
    var label = item.getAttribute('data-cr-nav');
    closeMenu();
    if (label) {
      event.preventDefault();
      activateNav(label);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeMenu();
  });

  // A menu left open while the viewport grows past the breakpoint would hide the
  // page behind a backdrop with no visible way to close it.
  window.addEventListener('resize', function () {
    if (window.innerWidth > 900) closeMenu();
  });

  /**
   * The contact form's send button.
   *
   * Bound once on the document rather than on the button, because React
   * replaces that button on every re-render and a per-node listener would go
   * with it. Capture phase, so this runs before the bundle's own handler and
   * can stop it: `sendMsg` would report "Message sent ✓" over a message nobody
   * had sent, and its setState would re-render the panel out from under the
   * request that is actually sending it.
   *
   * site-hook.js has a capture listener on the same event, and runs first; the
   * labels this button carries ("Send message", "Sending…", "Message sent ✓")
   * are none of its BOOKING_LABELS, so the two never both act.
   */
  document.addEventListener(
    'click',
    function (event) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;

      var target = event.target;
      var button = target && target.closest ? target.closest('button') : null;
      if (!button) return;

      var panel = button.closest('.panel[' + MESSAGE_PANEL_FLAG + ']');
      if (!panel || button !== messageFields(panel).button) return;

      event.preventDefault();
      event.stopPropagation();

      try {
        sendMessage(panel);
      } catch (err) {
        console.warn('[site-enhance]', err);
      }
    },
    true,
  );

  // -------------------------------------------------------------------------
  // Apply, and keep applying
  // -------------------------------------------------------------------------

  var queued = false;

  function apply() {
    queued = false;
    try {
      // The unpacked bundle has no title of its own; keep the tab right.
      if (document.title !== 'Coyote Ridge Airsoft') document.title = 'Coyote Ridge Airsoft';
      ensureStyles();
      renameBookLinks();
      hideRemovedFaqs();
      hideSafetyBrief();
      enhanceNav();
      enhanceBrandMark();
      enhanceFooter();
      enhanceHero();
      fixFieldSize();
      enhanceHomeGallery();
      enhanceAboutPhotos();
      updateAllStripArrows();
      enhanceContact();
      enhanceMessageForm();
      enhanceSchedules();
      enhanceGamesPage();
      enhanceGames();
      enhancePartyPage();
      enhanceSchedulePage();
      rewriteEmDashes();
    } catch (err) {
      // A broken enhancement must not take the page down with it.
      console.warn('[site-enhance]', err);
    }
  }

  function schedule() {
    if (queued) return;
    queued = true;
    // Coalesce a render's worth of mutations -- including the ones apply() makes
    // itself, which would otherwise feed straight back into the observer. A
    // timer rather than requestAnimationFrame: rAF is paused in a backgrounded
    // tab, which would leave `queued` stuck true and stop reapplying for good.
    setTimeout(apply, 16);
  }

  new MutationObserver(schedule).observe(document, { childList: true, subtree: true });
  apply();
})();
