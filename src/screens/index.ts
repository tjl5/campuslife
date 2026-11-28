import { registerScreens } from '../app/registry';
import { HomeScreen } from './home/Home';
import { ExploreScreen, FiltersSheet, SearchScreen } from './explore/Explore';
import { EventDetailsScreen } from './event/EventDetails';
import { ConfirmedScreen, RegistrationSheet, WaitlistScreen } from './event/Registration';
import { CancelSheet, MyEventsScreen, TicketScreen } from './myevents/MyEvents';
import { RateScreen, ThanksScreen } from './feedback/Feedback';

registerScreens({
  H1: HomeScreen,
  X1: ExploreScreen,
  X2: SearchScreen,
  X3: FiltersSheet,
  E1: EventDetailsScreen,
  R1: RegistrationSheet,
  R2: ConfirmedScreen,
  R3: WaitlistScreen,
  M1: MyEventsScreen,
  M3: TicketScreen,
  M4: CancelSheet,
  F1: RateScreen,
  F2: ThanksScreen,
});

import { CreateAccountScreen, ForgotScreen, SignInScreen, SplashScreen, VerifyScreen } from './start/Start';
import { BioScreen, GoalsScreen, InterestsScreen, LoaderScreen, PhotoScreen, StatusScreen } from './onboarding/Onboarding';
import { TourComplete, TourOverlay } from './home/Tour';

registerScreens({
  A1: SplashScreen,
  A2: SignInScreen,
  A3: ForgotScreen,
  A4: CreateAccountScreen,
  A5: VerifyScreen,
  O1: PhotoScreen,
  O2: BioScreen,
  O3: StatusScreen,
  O4: InterestsScreen,
  O5: GoalsScreen,
  O6: LoaderScreen,
  T1: TourOverlay,
  T2: TourComplete,
});

import { AssistantScreen } from './myevents/Assistant';
import { ApplicationStatusScreen, ChannelScreen, ClubPage, ClubReviewScreen, ClubsScreen, CreateClubScreen, LeaveClubSheet, MemberScreen } from './clubs/Clubs';
import { EditProfileScreen, NotificationsScreen, ProfileScreen, WhatsNewScreen } from './shared/Shared';
import { AppearanceScreen, LanguageScreen, LogoutDialog, NotifPrefsScreen, PrivacyScreen, SettingsScreen } from './settings/Settings';

registerScreens({
  M2: MyEventsScreen,
  M5: AssistantScreen,
  C1: ClubsScreen,
  C2: ClubPage,
  C3: ChannelScreen,
  C4: MemberScreen,
  C5: ClubReviewScreen,
  C6: CreateClubScreen,
  C7: ApplicationStatusScreen,
  C8: LeaveClubSheet,
  N1: NotificationsScreen,
  N2: WhatsNewScreen,
  P1: ProfileScreen,
  P2: EditProfileScreen,
  S1: SettingsScreen,
  S2: AppearanceScreen,
  S3: LanguageScreen,
  S4: PrivacyScreen,
  S5: NotifPrefsScreen,
  S6: LogoutDialog,
  H2: HomeScreen,
  H3: HomeScreen,
  X4: ExploreScreen,
});
