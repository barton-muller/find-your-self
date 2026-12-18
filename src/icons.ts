// Inline SVG icons from Material Symbols (outlined, 400). Only the files listed in the glob are bundled: add a name there to use a new one.
// The starter's own screens use the first line; the second line is what this app adds.
const files = import.meta.glob('../node_modules/@material-symbols/svg-400/outlined/{redo,checklist,inbox,settings,undo,add,close,delete,cloud_done,cloud_off,sync,sync_problem,home,work,flight,hotel,restaurant,shopping_cart,fitness_center,book,music_note,favorite,star,pets,category,mail,drafts,logout,login,account_circle,folder,folder_open,key,check,arrow_drop_down,content_copy,share,train,directions_bus,directions_boat,directions_car,directions_bike,directions_walk,arrow_forward,bedtime,format_list_bulleted,map,timeline,warning,call_split,cloud,remove,keyboard_arrow_up,keyboard_arrow_down,swap_vert,my_location,bed,download,bolt,fit_screen,wb_sunny,rainy,flag,location_on,help,menu_book,calendar_month,upload,lock,archive,link,stars,chevron_right,send,restore,history}.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
// The files carry no fill, which renders black inside shadow roots: make every icon follow the text colour.
const byName = (n: string) => (files[`../node_modules/@material-symbols/svg-400/outlined/${n}.svg`] ?? '').replace('<svg', '<svg fill="currentColor"');

export const ITEM_ICONS = ['home', 'work', 'flight', 'hotel', 'restaurant', 'shopping_cart', 'fitness_center', 'book', 'music_note', 'favorite', 'star', 'pets'] as const;
export const icon = byName;
