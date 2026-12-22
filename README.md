# mkpets

MK Pets: pet services in Milton Keynes. Plain HTML, CSS and JavaScript, no build step. GitHub Pages publishes whatever is on `main`.

## Change things

Nearly everything is in `assets/js/data.js`:

- **Price:** `PRICE` is the one price for everything, `SHARE` is the part that goes to the neighbour who does it, `SECOND` is what a second dog costs as a part of the price. The page works out every total from these. No price shows on the homepage, only once someone opens a service.
- **Services:** `FOR` lists the services for each kind of pet. Remove one there to take it off the site. Grooming, overnight care and pet taxis are written but not offered: add `groom`, `night` or `taxi` to bring one back. They would show the same price, so give them their own first.
- **Questions:** each service in `SERVICE` lists what the request form asks.
- **Requests:** `requestUrl: 'formsubmit'` sends each request from the page to the MK contact address through FormSubmit. The first one makes FormSubmit email an "Activate Form" link; requests are held until it is clicked. If a request can't be sent, the page offers the person's own email app instead.
- **Vets:** `VETS` comes from the RCVS register. The emergency numbers above it were checked on each service's own site on 21 December 2026. Check them again now and then. For Vets Now, its own page gives 01908 590944 (used here) while the RCVS register gives 01908 509500, so ring it once to be sure.

## Before offering a service

- **Walks:** The Parks Trust licenses every professional dog walker who uses MK's parks (theparkstrust.com, Licensed activities). At most 4 dogs per walker, and insurance.
- **Overnight care and home visits:** no council licence, because the pet stays in its own home.
- **Boarding or day care:** needs an animal licence from Milton Keynes City Council, even to arrange it at someone else's home. That is why neither is on the site.
- **Pet taxi:** trips over 65km need an animal transporter authorisation.

## Pictures

The animals are 3D renders on clear backgrounds. The first colour of each pet is `KIND` in `data.js`. The name on the bowl is the text box itself, laid over the front of the bowl.

## Address

The share picture and canonical link in `index.html` use https://2413003.github.io/mkpets/. Change both when the site gets its own domain.

## Keep

- `CNAME`, once it is added: it holds the domain.
- The "Area data © OpenStreetMap" link in the footer.
