import { Experience, Requirement, Stat, Statistic, Skill } from './common';

type ReqNode = Exclude<Requirement, Record<'Not', Requirement>>;
type ReqChild = ReqNode | Record<'Not', ReqNode>;

export function resolveAffStatPlaceholder(
  stat: Stat,
  affSubskill: string
): Stat {
  if (stat.Kind !== Statistic.Skill) return stat;

  const resolved = 'Speciality' in stat && stat.Speciality === '!'
    ? { ...stat, Speciality: affSubskill }
    : stat;

  switch (resolved.Skill) {
    case Skill.Language:
    case Skill.Career:
    case Skill.Protocol:
    case Skill.Streetwise:
    case Skill.Survival:
    case Skill.Art:
    case Skill.Interest:
      return resolved.Subskill === '!'
        ? { ...resolved, Subskill: affSubskill }
        : resolved;
    default:
      return resolved;
  }
}

export function resolveAffStatPlaceholders(
  stats: Stat[],
  affSubskill: string
): Stat[] {
  return stats.map(stat => resolveAffStatPlaceholder(stat, affSubskill));
}

export function resolveAffReq(
  req: Requirement,
  affSubskill: string
): Requirement {
  if ('Not' in req) {
    return {
      ...req,
      Not: resolveAffReqNode(req.Not, affSubskill)
    };
  }
  return resolveAffReqNode(req, affSubskill);
}

function resolveAffReqChild(
  req: ReqChild,
  affSubskill: string
): ReqChild {
  if ('Not' in req) {
    return {
      Not: resolveAffReqNode(req.Not, affSubskill)
    };
  }
  return resolveAffReqNode(req, affSubskill);
}

function resolveAffReqNode(
  req: ReqNode,
  affSubskill: string
): ReqNode {
  if ('And' in req) {
    return {
      ...req,
      And: req.And.map(child =>
        resolveAffReqChild(child, affSubskill)
      )
    };
  }
  if ('Or' in req) {
    return {
      ...req,
      Or: req.Or.map(child =>
        resolveAffReqChild(child, affSubskill)
      )
    };
  }
  if ('If' in req) {
    return {
      ...req,
      If: req.If.map(child =>
        resolveAffReqNode(child, affSubskill)
      ),
      Then: req.Then.map(child =>
        resolveAffReqNode(child, affSubskill)
      ),
      ...('Else' in req && req.Else
        ? {
          Else: req.Else.map(child =>
            resolveAffReqNode(child, affSubskill)
          )
        }
        : {})
    };
  }
  if ('Kind' in req) {
    const resolvedStat = resolveAffStatPlaceholder(req, affSubskill);
    if ('Level' in req) {
      return { ...resolvedStat, Op: req.Op, Level: req.Level };
    }
    return { ...resolvedStat, Op: req.Op, Exp: req.Exp };
  }
  return req;
}

export function resolveAffExperiencePlaceholder(
  experience: Experience,
  affSubskill: string
): Experience {
  if ('Or' in experience) {
    const resolved = {
      ...experience,
      Or: experience.Or.map(option =>
        resolveAffStatPlaceholder(option, affSubskill)
      )
    };
    return 'If' in experience && experience.If
      ? {
        ...resolved,
        If: resolveAffReq(experience.If, affSubskill)
      }
      : resolved;
  }
  if ('Pick' in experience) {
    const resolved = {
      ...experience,
      Pick: {
        ...experience.Pick,
        Options: experience.Pick.Options.map(option =>
          resolveAffStatPlaceholder(option, affSubskill)
        )
      }
    };
    return 'If' in experience && experience.If
      ? {
        ...resolved,
        If: resolveAffReq(experience.If, affSubskill)
      }
      : resolved;
  }
  if ('Set' in experience) {
    const resolved = {
      ...experience,
      Set: {
        ...experience.Set,
        Options: experience.Set.Options.map(option =>
          resolveAffStatPlaceholder(option, affSubskill)
        )
      }
    };
    return 'If' in experience && experience.If
      ? {
        ...resolved,
        If: resolveAffReq(experience.If, affSubskill)
      }
      : resolved;
  }

  const resolvedStat = resolveAffStatPlaceholder(experience, affSubskill);
  return 'If' in experience && experience.If
    ? {
      ...resolvedStat,
      Quantity: experience.Quantity,
      If: resolveAffReq(experience.If, affSubskill)
    }
    : { ...resolvedStat, Quantity: experience.Quantity };
}

export function resolveAffExperiencePlaceholders(
  experiences: Experience[],
  affSubskill: string
): Experience[] {
  return experiences.map(experience =>
    resolveAffExperiencePlaceholder(experience, affSubskill)
  );
}

export function resolveAffReqs(
  reqs: Requirement[],
  affSubskill: string
): Requirement[] {
  return reqs.map(req =>
    resolveAffReq(req, affSubskill)
  );
}
