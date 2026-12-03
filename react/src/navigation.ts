type BackNavigation = {
  canGoBack: () => boolean;
  back: () => void;
};

export function backOrNavigate(router: BackNavigation, fallback: () => void) {
  if (router.canGoBack()) {
    router.back();
  } else {
    fallback();
  }
}
