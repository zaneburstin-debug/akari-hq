-- Seed Akari ideas from PDFs + new Apple-for-AI idea
-- Run this in the Supabase SQL editor. It uses the first profile as the author.

DO $$
DECLARE
  user_id uuid;
  idea_physical_studio uuid;
  idea_agent_studio uuid;
  idea_flywheel uuid;
  idea_ai_gap uuid;
  idea_infrastructure uuid;
  idea_apple_for_ai uuid;
  idea_intelligence_simplified uuid;
  idea_1440 uuid;
  idea_why_now uuid;
  idea_two_pillars uuid;
BEGIN
  SELECT id INTO user_id FROM public.profiles ORDER BY created_at LIMIT 1;

  -- Core Akari thesis ideas
  INSERT INTO public.ideas (title, body, tags, created_by)
  VALUES (
    'Intelligence, simplified',
    'The Akari tagline and north star. Strip AI down to something anyone — a founder, a creator, a curious person — can walk into and use. No jargon, no friction. Make AI as intuitive as opening an app.',
    ARRAY['brand', 'positioning', 'thesis'],
    user_id
  ) RETURNING id INTO idea_intelligence_simplified;

  INSERT INTO public.ideas (title, body, tags, created_by)
  VALUES (
    'Apple for AI — the intuitive layer',
    E'Copy Apple\'s playbook. Apple didn\'t invent the smartphone — they made it intuitive. Akari doesn\'t need to invent new AI. We make AI as intuitive to adopt as Apple made the smartphone.\n\nKey principles:\n- Obsession over onboarding and first-use experience\n- Hide complexity behind beautiful, simple interfaces\n- Design a physical space where interaction feels premium and effortless\n- Vertical integration: studio (hardware), agents (software), community (ecosystem)\n- Premium pricing for premium simplicity — don\'t race to the bottom\n\nThis is the strategic framing for every product decision.',
    ARRAY['strategy', 'positioning', 'thesis', 'apple'],
    user_id
  ) RETURNING id INTO idea_apple_for_ai;

  INSERT INTO public.ideas (title, body, tags, created_by)
  VALUES (
    'The physical studio — IRL AI makerspace',
    E'A physical space where people come to create, learn, and build with AI hands-on. Not workshops. Not demos. A working studio where AI is the active collaborator in product design, content creation, and business development.\n\nRevenue:\n- Studio memberships (monthly tiers for individuals, teams, creative studios)\n- Production sessions (day-rate bookings for AI-assisted product design and sampling)\n\nDrives: community, deal flow, brand credibility.',
    ARRAY['product', 'studio', 'physical', 'pillar'],
    user_id
  ) RETURNING id INTO idea_physical_studio;

  INSERT INTO public.ideas (title, body, tags, created_by)
  VALUES (
    'The agent studio — custom AI for verticals',
    E'Custom AI agents built for specific industry verticals — not generic tools. Purpose-built engines for CPG, finance, health, and more.\n\nModel: retainer-based, high-margin, compounding in value as each agent learns.\n\nProof points already live: KRONOS (autonomous market prediction engine), Pure Fusion (CPG intelligence agent).\n\nConverts studio community into enterprise clients.',
    ARRAY['product', 'agents', 'enterprise', 'pillar', 'revenue'],
    user_id
  ) RETURNING id INTO idea_agent_studio;

  INSERT INTO public.ideas (title, body, tags, created_by)
  VALUES (
    'The flywheel — studio → agents → expansion',
    E'Studio drives community, deal flow, and brand credibility.\n→ Agent studio converts that community into enterprise clients.\n→ Agent revenue funds physical expansion.\n→ Bigger physical presence drives more community.\n\nEach turn of the flywheel compounds. This is the defensible moat.',
    ARRAY['strategy', 'flywheel', 'growth'],
    user_id
  ) RETURNING id INTO idea_flywheel;

  INSERT INTO public.ideas (title, body, tags, created_by)
  VALUES (
    'The AI adoption gap is the market',
    E'The gap between "we use AI" and "AI is working for us" is the largest it has ever been — and widening.\n\n- 78% of enterprises use AI in at least one function (McKinsey 2025)\n- Only 1% have reached AI maturity (McKinsey 2025)\n- 95% of AI pilots never exit proof-of-concept (MIT 2026)\n- #1 barrier cited by 50% of businesses: lack of skilled people to bridge it\n\nThis gap IS the Akari market. The on-ramp doesn\'t exist yet. We build it.',
    ARRAY['market', 'thesis', 'opportunity'],
    user_id
  ) RETURNING id INTO idea_ai_gap;

  INSERT INTO public.ideas (title, body, tags, created_by)
  VALUES (
    'AI as infrastructure — for business and people',
    E'Reframe AI from "a tool" to "infrastructure." Like electricity or the internet, it becomes the layer underneath everything.\n\nAkari sells the on-ramp to that infrastructure: skilled people, trusted partners, physical spaces to learn and build.\n\nWhat happens if businesses don\'t make the shift:\n- $87M average annual revenue loss for enterprises that lag\n- 41% say slow AI rollouts have already put them behind competitors\n- 30-50% lower operating costs at AI-first companies\n- 60% higher revenue growth projected for AI leaders by 2027',
    ARRAY['thesis', 'infrastructure', 'market'],
    user_id
  ) RETURNING id INTO idea_infrastructure;

  INSERT INTO public.ideas (title, body, tags, created_by)
  VALUES (
    'Why now — the perfect collision',
    E'- AI awareness is near-universal, real adoption is broken\n- Infrastructure layer (skilled people, trusted partners, physical spaces) does not exist yet\n- 96% of small business owners plan to adopt AI\n- 72% of new businesses launching in 2025 are embedding AI from day one\n\nThe demand is there. The on-ramp is not. Window is open and closing — first-mover wins the category.',
    ARRAY['timing', 'strategy', 'urgency'],
    user_id
  ) RETURNING id INTO idea_why_now;

  INSERT INTO public.ideas (title, body, tags, created_by)
  VALUES (
    'Two pillars, one flywheel',
    E'Everything about Akari is this structure:\n\nPILLAR 1: Physical studio (IRL makerspace, studio memberships, production sessions)\nPILLAR 2: Agent studio (custom vertical AI agents, enterprise retainers)\n\nThey feed each other. Simplicity of the dual structure is a feature — keeps the company focused.',
    ARRAY['strategy', 'structure', 'clarity'],
    user_id
  ) RETURNING id INTO idea_two_pillars;

  INSERT INTO public.ideas (title, body, tags, created_by)
  VALUES (
    '14:40 — sand in the hourglass',
    E'The 14:40 concept — visual identity built around an hourglass with red sand. 1440 = minutes in a day.\n\nEvery day is finite. The window for AI adoption is closing. The businesses that don\'t move now will be left behind. Akari is how you use your 14:40 — every minute of every day — with AI working for you, not against you.\n\nCan be used as: a campaign, a waitlist ritual, a studio installation, a brand motif across all touchpoints.',
    ARRAY['brand', 'identity', '14:40', 'urgency'],
    user_id
  ) RETURNING id INTO idea_1440;

  -- Connections between ideas
  INSERT INTO public.idea_connections (source_idea_id, target_idea_id, relationship, note, created_by) VALUES
    (idea_apple_for_ai, idea_intelligence_simplified, 'supports', 'Apple-for-AI framing is how we deliver on the tagline', user_id),
    (idea_apple_for_ai, idea_physical_studio, 'enables', 'The studio is our "Apple Store" — premium physical onboarding', user_id),
    (idea_apple_for_ai, idea_agent_studio, 'enables', 'Agents are our "iOS" — the software layer that makes AI intuitive per vertical', user_id),
    (idea_two_pillars, idea_physical_studio, 'related', 'Pillar 1', user_id),
    (idea_two_pillars, idea_agent_studio, 'related', 'Pillar 2', user_id),
    (idea_flywheel, idea_physical_studio, 'enables', 'Studio drives community', user_id),
    (idea_flywheel, idea_agent_studio, 'enables', 'Agents convert community to revenue', user_id),
    (idea_ai_gap, idea_infrastructure, 'supports', 'The gap is why the infrastructure layer is the business', user_id),
    (idea_why_now, idea_ai_gap, 'supports', 'The timing is defined by the size of the gap', user_id),
    (idea_1440, idea_intelligence_simplified, 'supports', 'The urgency messaging reinforces simplicity as a necessity, not a luxury', user_id),
    (idea_1440, idea_why_now, 'supports', 'Same argument: time is finite, window is closing', user_id);

END $$;
