// The product (lessons, community, people, profile) lives apart from the website.
// Add a path here to move a page into the app area.
const APP = /^\/(modules|community|u|account|write|skills|simulator|diagnostic|pricing|twin\/connect)(\/|$)/;
export const isAppPath = (pathname: string) => APP.test(pathname);
