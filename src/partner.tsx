import { Button } from '@toss/tds-mobile';
import bundled from '../data/partner.json';
import { PARTNER_PATH, useRemote } from './remote';
import { openLink } from './storage';

interface Partner {
  on: boolean;
  url: string;
  title: string;
  text: string;
  button: string;
}

function isPartner(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const p = value as Partial<Partner>;
  return (
    typeof p.on === 'boolean' && [p.url, p.title, p.text, p.button].every((text) => typeof text === 'string')
  );
}

export default function PartnerCard() {
  const [partner] = useRemote<Partner>(PARTNER_PATH, bundled, isPartner);

  if (!partner.on || !/^intoss:\/\/[a-z0-9-]+/.test(partner.url)) return null;

  return (
    <article className="card partner">
      <h2>{partner.title}</h2>
      <p className="summary">{partner.text}</p>
      <Button display="block" variant="weak" size="medium" onClick={() => void openLink(partner.url)}>
        {partner.button}
      </Button>
    </article>
  );
}
