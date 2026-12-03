# Placement release rollback reference

Recorded from the Vercel alias API on 3 December 2026.

| Item | Recorded value |
|---|---|
| Production domain | www.lanxgrow.com |
| Website Vercel project | prj_P6u3zerqreilg8Ults1ijr7T4cVu |
| Current alias target and rollback reference | dpl_FpqzhoVubHYfTPoBF4MLnYyEbSBM |
| Current deployment URL | lanxgrow2-0website-h7rme2hnh-apoorvamishra0401-cmds-projects.vercel.app |
| Combined preview | dpl_Cx1zECHjj2sqS7qJRG4RkFJJarp4 |
| Combined preview URL | lanxgrow2-0website-gj1fbshzx-apoorvamishra0401-cmds-projects.vercel.app |

The Vercel alias list filtered by rollback deployment returned only
www.lanxgrow.com. Production promotion and rollback were not executed.
This is a recorded alias target, not a tested rollback or a retention lock.
Vercel reported the current live alias target with target null. Before a
future promotion, recheck the alias and confirm the approved restoration
mechanism can point www.lanxgrow.com back to the exact deployment.
Leave the apex redirect and app domain outside the website change.
