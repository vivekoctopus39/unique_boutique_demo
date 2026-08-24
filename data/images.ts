/**
 * Unsplash placeholder helper.
 *
 * Every image in this phase is a stock placeholder — swap the ids for real
 * catalogue photography when the media pipeline lands. `SmartImage` renders a
 * branded fallback tile if any of these fail to load, so a dead id never
 * shows up as a broken image in the UI.
 */
export const unsplash = (id: string, w = 900): string =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

/** Curated placeholder pool, grouped by the look they stand in for. */
export const IMG = {
  saree1: unsplash("1610030469983-98e550d6193c"),
  saree2: unsplash("1596704017254-9b121068fb31"),
  saree3: unsplash("1594633312681-425c7b97ccd1"),
  saree4: unsplash("1585914924626-15adac1e6402"),
  saree5: unsplash("1602810318383-e386cc2a3ccf"),
  saree6: unsplash("1595777457583-95e059d581b8"),
  suit1: unsplash("1596993100471-c3905dafa78e"),
  suit2: unsplash("1591369822096-ffd140ec948f"),
  suit3: unsplash("1614252369475-531eba835eb1"),
  suit4: unsplash("1617627143750-d86bc21e42bb"),
  suit5: unsplash("1585487000160-6ebcfceb0d03"),
  suit6: unsplash("1618354691373-d851c5c3a990"),
  lehenga1: unsplash("1600950207944-0d63e8edbc3f"),
  lehenga2: unsplash("1583846783214-7229a91b20ed"),
  lehenga3: unsplash("1612722432474-b971cdcea546"),
  lehenga4: unsplash("1595475207225-428b62bda831"),
  indo1: unsplash("1621786030484-4c855eed6974"),
  indo2: unsplash("1603189343302-e603f7add05a"),
  indo3: unsplash("1606760227091-3dd870d97f1d"),
  indo4: unsplash("1620799140408-edc6dcb6d633"),
  premium1: unsplash("1567401893414-76b7b1e5a7a5"),
  premium2: unsplash("1490481651871-ab68de25d43d"),
  premium3: unsplash("1483985988355-763728e1935b"),
  premium4: unsplash("1469334031218-e382a71b716b"),
  editorial1: unsplash("1445205170230-053b83016050", 1600),
  editorial2: unsplash("1441984904996-e0b6ba687e04", 1600),
  editorial3: unsplash("1479064555552-3ef4979f8908", 1600),
  editorial4: unsplash("1533659124865-d6072dc035e1", 1600),
  craft1: unsplash("1558769132-cb1aea458c5e"),
  craft2: unsplash("1487222477894-8943e31ef7b2"),
  craft3: unsplash("1526304640581-d334cdbbf45e"),
  craft4: unsplash("1509319117193-57bab727e09d"),
  craft5: unsplash("1552374196-c4e7ffc6e126"),
  craft6: unsplash("1571945153237-4929e783af4a"),
} as const;
