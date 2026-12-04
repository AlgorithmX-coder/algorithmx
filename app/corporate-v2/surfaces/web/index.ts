/* Browser surfaces B1 to B4 (rollout design, section 3). Each fills its
 * container and is driven by props; none carries course wording.
 *
 * B1  MicrosoftSignIn     the Microsoft 365 sign-in page, on any address
 *     FakeUpdatePage      a news site with a fake "browser out of date" pop-up
 *     EdgeExtras          Edge's extensions menu, extension pop-ups and the
 *                         downloads flyout, drawn over a BrowserFrame
 *     ExtensionPopup      a third-party "summarise this page" pop-up
 * B2  ShareDialog         SharePoint / OneDrive Share dialog and Link settings
 *     OneDriveFiles       the OneDrive page behind it
 * B3  PdfViewer           Edge's PDF viewer with a real text layer
 * B4  FinanceApp          the firm's accounts-payable web app ("Ledgerwell") */

export { default as MicrosoftSignIn, type SignInStep, type MicrosoftSignInProps } from "./MicrosoftSignIn";
export { default as FakeUpdatePage, type NewsSite, type FakeUpdatePopup } from "./FakeUpdatePage";
export { default as EdgeExtras, DownloadsButton, ExtensionPopup, ExtIcon, type EdgeDownload, type EdgeExtension, type EdgeFlyout, type EdgeExtrasProps } from "./EdgeExtras";
export { default as ShareDialog, OneDriveFiles, type ShareAudience, type ShareRole, type SharePerson, type ShareLink, type ShareState, type ShareDialogProps } from "./ShareDialog";
export { default as PdfViewer, parseMarks, plainText, countMatches, type PdfBlock, type PdfPage, type PdfViewerProps } from "./PdfViewer";
export { default as FinanceApp, type FinSupplier, type FinOrder, type FinInvoice, type FinRun, type FinRunItem, type FinView, type FinChange, type FinanceAppProps } from "./FinanceApp";
export { Ic } from "./Icon";
