export type RoomId = 'kitchen' | 'bedroom' | 'living';

export type ToolId = 'hand' | 'towel' | 'sponge' | 'broom';

export interface ToolDef {
  id: ToolId;
  key: string;
  name: string;
  icon: string;
  actionVerb: string;
  hint: string;
}

export const TOOLS: ToolDef[] = [
  {
    id: 'hand',
    key: '1',
    name: 'Hand',
    icon: 'pan_tool',
    actionVerb: 'Organise',
    hint: 'Arrange shelves, clothes & bedding',
  },
  {
    id: 'towel',
    key: '2',
    name: 'Towel',
    icon: 'dry_cleaning',
    actionVerb: 'Wipe',
    hint: 'Wipe tables, counters & desks',
  },
  {
    id: 'sponge',
    key: '3',
    name: 'Sponge',
    icon: 'cleaning_services',
    actionVerb: 'Scrub',
    hint: 'Scrub dishes & greasy stove',
  },
  {
    id: 'broom',
    key: '4',
    name: 'Broom',
    icon: 'mop',
    actionVerb: 'Sweep',
    hint: 'Sweep dust & crumbs off floor',
  },
];

export const TOOL_MAP: Record<ToolId, ToolDef> = {
  hand: TOOLS[0],
  towel: TOOLS[1],
  sponge: TOOLS[2],
  broom: TOOLS[3],
};

export interface ChoreSpot {
  id: string;
  title: string;
  obj: string;
  tool: ToolId;
  xp: number;
  coins: number;
}

export interface RoomData {
  id: RoomId;
  name: string;
  icon: string;
  previewMessy: string;
  previewClean: string;
  desc: string;
  spots: ChoreSpot[];
}

export const LEVEL_TITLES = [
  'Beginner',
  'Apprentice',
  'Explorer',
  'Champion',
  'Master',
] as const;

export const ROOMS: Record<RoomId, RoomData> = {
  kitchen: {
    id: 'kitchen',
    name: 'Kitchen',
    icon: 'countertops',
    previewMessy:
      'https://lh3.googleusercontent.com/aida/ALJJyrBIdmx1HO1IM1uzaxKkkZZy9cwwbNTL2gQsZYGWFVhmAebCMXukoRB2swye05BL2J6eYqdCKUOknXYfobx-DGpQYHru6Qbu7nFBbJKTLjE_nsUQCVwdlwwi5EdIE8ls8NYWwNL1cuFvyut9Xrlq3w_zZcZu5lwiyumXq_yXtRY5sCebJW2ylgZxht-dH3PdWQ381S_3wW06R7SEuCQem79NylCCXZH02sast5KCI-Olo5In4gBWYEk4vq9EwkQ',
    previewClean:
      'https://lh3.googleusercontent.com/aida/ALJJyrCKbTMMNRmzm8fBZCGuW6gnfqpPZgnjLxQaagmGB1g0UWwUK3_nvCsppRvNODPRNl5LqYdiSWFlTPlOvPzQmvifXNxrwwa6M2OOm78dHeBB7IbQabd9LY8qHiiKSX9UjfZ-5iAsjWRq3HyoNT1RTr07e8Ak3wP32OUSAwpQCpBl6qAUm0wxwCkopqYY4bd3G19vNd6pSl0WCQ2KkYQV6kawHSU0NEF5uWDU6E8zaXcXpTH5K9JsPk4Hvzozwlw',
    desc: 'Turn on the tap to scrub dirty plates, wipe the marble island with a towel, organize pantry shelves, and sweep the floor.',
    spots: [
      {
        id: 'k_sink',
        title: 'Wash Plates in Sink',
        obj: 'Turn on the faucet and scrub stacked dirty plates clean.',
        tool: 'sponge',
        xp: 70,
        coins: 45,
      },
      {
        id: 'k_island',
        title: 'Wipe Marble Island',
        obj: 'Use your towel to wipe spills and crumbs off the marble island.',
        tool: 'towel',
        xp: 40,
        coins: 25,
      },
      {
        id: 'k_shelf',
        title: 'Organise Pantry Shelves',
        obj: 'Explore the wall shelves and straighten spice jars & canisters.',
        tool: 'hand',
        xp: 30,
        coins: 20,
      },
      {
        id: 'k_stove',
        title: 'Scrub Gas Stove',
        obj: 'Scrub burnt splatters around the gas burners.',
        tool: 'sponge',
        xp: 40,
        coins: 25,
      },
      {
        id: 'k_floor',
        title: 'Sweep Kitchen Floor',
        obj: 'Hold the broom to sweep spilled flour and crumbs off the oak floor.',
        tool: 'broom',
        xp: 50,
        coins: 30,
      },
    ],
  },
  bedroom: {
    id: 'bedroom',
    name: 'Bedroom',
    icon: 'bed',
    previewMessy:
      'https://lh3.googleusercontent.com/aida/ALJJyrCENgO30K2Ug6rg5MJTahw2tDWL9x9trNjrAnv773Bb15nVqqKJkRu_T82aXErcld1WL-4GtGNcNOmJd66n8xmELpw8aLhWPgyXnnphM4JL4RdvUO7BXXu5t5vByEyFpj62UhpclyCNsrpj7GBbHtgHcH89dyJw3-3IKcJ5ikOcqMRlI27I46jX3Qtdghh4D2m-5GmXmHjwxEL45tCMxrAbAzTyEXZE_aVmoSjSbdQvdLAtt8h2QYWApzTqgrY',
    previewClean:
      'https://lh3.googleusercontent.com/aida/ALJJyrDt86dzDtCpxFzVM9w5iq3WdaNsZ6ehbpfJlVlenhfzEbzS9UGqyPpB0ZcDqmHeOo-O7mBq0TOztB12305APqu0IHCbRpT-pcydJRUhNslPhzVJTPj3VAH0FsNY2cQMDVjX3lol_tIdvT6qgc0Cqv2D5QMcZEtpyNndXFrbn3yGcxgb5MB8lqdarG4kbP-Eq5AR2NtbHQHcsoKiywv1wZO_pF7TH9ixbUpta7JIl8bzQR-bNq4Smpu4AIXjm94',
    desc: 'Make the queen bed, fold clothes into wardrobe shelves, wipe the study desk with a towel, and sweep the floor.',
    spots: [
      {
        id: 'b_bed',
        title: 'Make Queen Bed',
        obj: 'Smooth the rumpled duvet and fluff the crooked pillows.',
        tool: 'hand',
        xp: 45,
        coins: 30,
      },
      {
        id: 'b_wardrobe',
        title: 'Organise Wardrobe Shelves',
        obj: 'Inspect the open wardrobe shelves and fold messy clothes neatly.',
        tool: 'hand',
        xp: 45,
        coins: 30,
      },
      {
        id: 'b_desk',
        title: 'Wipe Study Desk',
        obj: 'Wipe coffee rings and dust off the walnut study desk with a towel.',
        tool: 'towel',
        xp: 35,
        coins: 20,
      },
      {
        id: 'b_clothes',
        title: 'Pick Up Floor Clothes',
        obj: 'Collect scattered clothes and place them into the laundry hamper.',
        tool: 'hand',
        xp: 30,
        coins: 20,
      },
      {
        id: 'b_floor',
        title: 'Sweep Bedroom Floor',
        obj: 'Sweep dust bunnies from under the desk and around the rug.',
        tool: 'broom',
        xp: 50,
        coins: 30,
      },
    ],
  },
  living: {
    id: 'living',
    name: 'Living Room',
    icon: 'weekend',
    previewMessy:
      'https://lh3.googleusercontent.com/aida/ALJJyrBHJVTSTnQh2sNMkb3pruILYTW_iYUmX06hGF5f4RY1qdzQs8P-GBAtT0YLZ8Yu6RivjWctht6DmpYtHHGLgbY8xvO-Am1-npW92bk2XtJ1ShuL1mrmo8IyTe-Fp014WOea5lpfCw73dXA7dHta0Kr2JfMiOsCSJ7DqgeAQ2fnQonVU9pNMXhRKoWbnRJcLMNJ70a5OGs-BvcyEJJgtAOuPGNy3KQ-DSY2Y2AW7EX8dyq_EWHPDbGq4SfZ1Tg',
    previewClean:
      'https://lh3.googleusercontent.com/aida/ALJJyrAcL6GgK3WG-SRAKYZ4EzG9k1ZRAlX9gY0mt-KhrZ9qL0jplcnl0wtcPsQsIbrCq7kI3UCC-DsvWcREVr56EU6NM4-Hiy_vrPQf0SBbFzNdr4_BGjV8fBWzwT3QU5wymKg7ObTrbJzPuyggeSoI_LIH0BycGfKvzwhZRpnLHtBTiFflknLqwloeb-D3Lnni-tcOv0QzR361vbqAVcztWM9OZ3GTSmJSYWVwmIqDJeRcy0yupNxhcPr2T9iqeg',
    desc: 'Straighten the walnut bookshelf, fluff sofa cushions, wipe the marble coffee table with a towel, and sweep the woven rug.',
    spots: [
      {
        id: 'l_shelf',
        title: 'Organise Bookshelf',
        obj: 'Walk up to the walnut bookshelf and straighten tilted books on each shelf.',
        tool: 'hand',
        xp: 45,
        coins: 30,
      },
      {
        id: 'l_sofa',
        title: 'Arrange Sofa Cushions',
        obj: 'Place fallen throw pillows back and fold the blanket.',
        tool: 'hand',
        xp: 35,
        coins: 20,
      },
      {
        id: 'l_table',
        title: 'Wipe Coffee Table',
        obj: 'Wipe drink stains and stack messy magazines on the coffee table.',
        tool: 'towel',
        xp: 40,
        coins: 25,
      },
      {
        id: 'l_console',
        title: 'Dust Media Shelf',
        obj: 'Wipe dust off the TV console shelves with your microfiber towel.',
        tool: 'towel',
        xp: 35,
        coins: 20,
      },
      {
        id: 'l_rug',
        title: 'Sweep Living Rug',
        obj: 'Use the broom to sweep crumbs and dust off the woven rug.',
        tool: 'broom',
        xp: 60,
        coins: 35,
      },
    ],
  },
};

export const ROOM_LIST: RoomData[] = [
  ROOMS.kitchen,
  ROOMS.bedroom,
  ROOMS.living,
];
