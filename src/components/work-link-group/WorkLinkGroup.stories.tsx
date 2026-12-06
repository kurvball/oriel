import { WorkLink } from '../work-link/index.ts';
import { WorkLinkGroup } from './WorkLinkGroup.tsx';

const actions = [{ id: 'new', label: 'Start new work here', onSelect: () => {} }];

const links = [
  <WorkLink
    key="carts"
    name="Saved carts"
    attention="needs"
    line="Approve step 2’s plan"
    onOpen={() => {}}
  />,
  <WorkLink
    key="search"
    name="Search filters"
    attention="running"
    reason="Two agents build step 3"
    onOpen={() => {}}
  />,
  <WorkLink key="receipts" name="Receipt emails" finished reason="Merged" onOpen={() => {}} />,
];

export default {
  title: 'Oriel/WorkLinkGroup',
  component: WorkLinkGroup,
  args: { label: 'Shop', attention: 'needs', actions, children: links, onOpenChange: () => {} },
};

export const Open = { args: { defaultOpen: true } };

export const ClosedNeedsYou = {};

export const ClosedAtWork = { args: { attention: 'running' } };

export const Quiet = { args: { attention: 'none', defaultOpen: true, children: links.slice(2) } };

export const ClosedQuiet = { args: { attention: 'none' } };
