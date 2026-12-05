import { CatalogData } from '../catalog';

/** A small, setting-free catalog for specs. */
export const testCatalog: CatalogData = {
  Kinds: [
    { Id: 'attribute', Label: 'Attribute', Progression: { PerLevel: 100 } },
    { Id: 'skill', Label: 'Skill', Progression: { Thresholds: [20, 30, 50, 80] },
      Params: { speciality: { Label: 'Speciality', Open: true, Prefix: ' (', Suffix: ')' } } },
    { Id: 'trait', Label: 'Trait', Progression: { PerLevel: 100 } }
  ],
  Stats: [
    { Id: 'attribute:might', Label: 'Might' },
    { Id: 'attribute:wit', Label: 'Wit' },
    { Id: 'skill:craft', Label: 'Craft', Params: { subskill: { Label: 'Sub-skill', Required: true,
      Options: [{ Id: 'wood', Label: 'Wood' }, { Id: 'metal', Label: 'Metal' }] } } },
    { Id: 'skill:lore', Label: 'Lore', Params: { subskill: { Label: 'Sub-skill', Required: true, Open: true } } },
    { Id: 'skill:running', Label: 'Running' },
    { Id: 'trait:fortune', Label: 'Fortune' },
    { Id: 'trait:knack', Label: 'Knack', Params: { skill: { Label: 'Skill', Required: true, Ref: 'skill' } } },
    { Id: 'trait:vow', Label: 'Vow', Params: { trigger: { Label: 'Trigger', Required: true, Open: true } } },
    { Id: 'trait:rival', Label: 'Rival', Params: { identity: { Label: 'Identity', Open: true, Hidden: true } } }
  ],
  Bindings: [{ Id: 'home', Label: 'Home' }]
};
