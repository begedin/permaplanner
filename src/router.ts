import {
  createRouter,
  createWebHistory,
  type RouteLocationNormalized,
  type RouteLocationRaw,
  type RouteRecordRaw,
  type RouterHistory,
} from 'vue-router';

import { findPlacedSpecies } from '@/calendar/calendarGardenPlants';
import { useAuthStore } from '@/auth/useAuthStore';
import { needsGardenSetup } from './useAuthGate';
import { useGardenStore } from '@/garden/useGardenStore';
import { useGardenSessionStore } from '@/session/useGardenSessionStore';

export const routeNames = {
  login: 'login',
  register: 'register',
  import: 'import',
  guilds: 'guilds',
  guildsDetail: 'guilds-detail',
  guildLayout: 'guild-layout',
  plants: 'plants',
  calendar: 'calendar',
  calendarDetail: 'calendar-detail',
  privacy: 'privacy',
} as const;

export const isGuildsRoute = (name: unknown): boolean =>
  name === routeNames.guilds ||
  name === routeNames.guildsDetail ||
  name === routeNames.guildLayout;

export const routeParam = (params: unknown, key: string): string | undefined => {
  const value = (params as Record<string, unknown>)[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
};

const publicRouteNames = new Set([
  routeNames.login,
  routeNames.register,
  routeNames.privacy,
]);

const selectionRedirect = (to: RouteLocationNormalized): RouteLocationRaw | undefined => {
  if (useGardenSessionStore().isBootstrapping) {
    return undefined;
  }

  if (to.name === routeNames.guildsDetail || to.name === routeNames.guildLayout) {
    const guilds = useGardenStore().guilds;
    const guildId = routeParam(to.params, 'guildId');
    if (guildId && !guilds.some((guild) => guild.id === guildId)) {
      return { name: routeNames.guilds };
    }
    if (
      to.name === routeNames.guildLayout &&
      !guilds.find((g) => g.id === guildId)?.path.length
    ) {
      return { name: routeNames.guildsDetail, params: { guildId } };
    }
  }

  if (to.name === routeNames.calendarDetail) {
    const speciesId = routeParam(to.params, 'speciesId');
    if (speciesId && !findPlacedSpecies(useGardenStore().seasonGroups, speciesId)) {
      return { name: routeNames.calendar };
    }
  }

  return undefined;
};

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/guilds' },
  {
    path: '/login',
    name: routeNames.login,
    component: () => import('@/auth/TheLogin.vue'),
  },
  {
    path: '/register',
    name: routeNames.register,
    component: () => import('@/auth/TheRegister.vue'),
  },
  {
    path: '/import',
    name: routeNames.import,
    component: () => import('@/session/TheLegacyImport.vue'),
  },
  {
    path: '/guilds',
    component: () => import('@/guilds/TheGarden.vue'),
    children: [
      {
        path: '',
        name: routeNames.guilds,
        component: () => import('@/map/GardenMap.vue'),
      },
      {
        path: ':guildId',
        children: [
          {
            path: '',
            name: routeNames.guildsDetail,
            component: () => import('@/map/GardenMap.vue'),
          },
          {
            path: 'layout',
            name: routeNames.guildLayout,
            component: () => import('@/map/GardenMap.vue'),
          },
        ],
      },
    ],
  },
  {
    path: '/plants',
    name: routeNames.plants,
    component: () => import('@/plants/ThePlants.vue'),
  },
  {
    path: '/calendar',
    name: routeNames.calendar,
    component: () => import('@/calendar/TheCalendar.vue'),
  },
  {
    path: '/calendar/:speciesId',
    name: routeNames.calendarDetail,
    component: () => import('@/calendar/TheCalendar.vue'),
  },
  {
    path: '/privacy',
    name: routeNames.privacy,
    component: () => import('./PrivacyPolicy.vue'),
  },
  { path: '/:pathMatch(.*)*', redirect: '/guilds' },
];

export const createAppRouter = (history: RouterHistory = createWebHistory()) => {
  const router = createRouter({ history, routes });
  router.beforeEach(async (to, from) => {
    const gardenSession = useGardenSessionStore();
    if (
      from.name &&
      to.name !== from.name &&
      (to.name === routeNames.import ||
        publicRouteNames.has(to.name as typeof routeNames.login)) &&
      !gardenSession.confirmLeave()
    ) {
      return false;
    }
    const auth = useAuthStore();
    if (auth.bootstrapping) {
      await auth.bootstrap();
    }

    const isPublic = publicRouteNames.has(to.name as typeof routeNames.login);

    if (!auth.user?.totpConfirmed && !isPublic) {
      return { name: routeNames.login, replace: true };
    }

    if (auth.user?.totpConfirmed && gardenSession.isBootstrapping) {
      await gardenSession.bootstrap();
    }

    if (
      auth.user?.totpConfirmed &&
      (to.name === routeNames.login || to.name === routeNames.register)
    ) {
      return { name: routeNames.guilds, replace: true };
    }

    if (
      auth.user?.totpConfirmed &&
      needsGardenSetup.value &&
      to.name !== routeNames.import &&
      !isPublic
    ) {
      return { name: routeNames.import, replace: true };
    }

    return selectionRedirect(to) ?? true;
  });

  return router;
};
