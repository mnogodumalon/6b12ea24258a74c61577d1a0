// Generated from the plan — the page „zeltlager-anmeldung“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { PAGE_BLOCKS } from '@/config/designs';
import { useZeltlagerAnmeldungPage } from '@/lib/journey/pages/ZeltlagerAnmeldung';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry } as unknown as BlockDrawers;

export default function ZeltlagerAnmeldung() {
  return <DesignedPage slug="zeltlager-anmeldung" blocks={PAGE_BLOCKS['zeltlager-anmeldung']} page={useZeltlagerAnmeldungPage()} draw={DRAW} />;
}
