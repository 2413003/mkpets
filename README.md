# mkpets

MK Pets: pet services in Milton Keynes. Plain HTML, CSS and JavaScript, no build step. GitHub Pages publishes whatever is on `main`.

## Booking

People pick a service, days and a time, pick when to meet us, and book. It is confirmed on the spot. They can skip a day or stop by themselves, free until 6pm the day before.

To switch it on:

1. In Supabase, open the SQL Editor, paste all of `supabase/booking.sql` and press Run.
2. Put the project's address and publishable key in `db` at the top of `assets/js/data.js`.
3. Open the private link the last line prints. That is the team page. Choose the estates you cover and booking opens there straight away.

The link works once, then that phone stays signed in. For another phone or a neighbour, make a new link on the team page, or run the file again.

**The team page** (`#team`) has the diary, bookings, who owes what each Friday and what each neighbour is owed, who covers which estates and when, puppy classes, and people waiting on estates nobody covers yet. Neighbours only see their own diary.

**The rules** are in part 2 of `booking.sql`: two-hour slots, how much fits in one, up to four dogs in a group, when first meetings can be, and the 6pm limit. Nothing can be booked twice over: bookings are handled one at a time.

**Free Supabase projects are paused after a quiet week**, and booking stops with them. Use a paid plan before taking real customers.

**Customers' details** are in a private part of the database that the website cannot read. They are wiped a year after someone's last booking. Nobody is emailed or texted, so look at the diary each day.

## Change things

Nearly everything else is in `assets/js/data.js`:

- **Price:** `PRICE` is the one price for everything, `SHARE` is the part that goes to the neighbour who does it, `SECOND` is what a second dog costs as a part of the price. No price shows on the homepage, only once someone opens a service. The database keeps the same numbers in `mkpets.settings` and refuses a booking if the two disagree, so change both.
- **Services:** `FOR` lists the services for each kind of pet. Remove one there to take it off the site.
- **Vets:** `VETS` comes from the RCVS register. The emergency numbers above it were checked on each service's own site on 21 December 2026. Check them again now and then. For Vets Now, its own page gives 01908 590944 (used here) while the RCVS register gives 01908 509500, so ring it once to be sure.

`index.html` is the homepage, `site.js` runs it and the vets page, `book.js` is booking, `team.js` is the team page, `api.js` talks to the database and `kit.js` holds what they share.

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
