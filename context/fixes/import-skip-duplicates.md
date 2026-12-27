# Import Skip Duplicates

## Problem

With Skip duplicates on, an import counted an item as a duplicate when its title and type matched an existing item and either `content` or `url` was equal. Text items have no `url` and links have no `content`, so the two missing values matched and the item was skipped even when its text or address was different. File and image items matched the same way, because their file was never compared.

## Fix

`importData` in `src/actions/import.ts` compares the one field that holds an item's content for its type (`contentForType`): the text for snippets, prompts, commands, and notes, the address for links, and the file URL for files and images. Missing, null, and an empty string all count as no content. A file URL is compared as it would be saved, so a file whose reference is dropped on import is still recognised the next time the same export is imported.

The checkbox label in the import dialog and the Import and export docs page say the same thing.

## Testing

- `src/actions/import.test.ts`: different text imported and an exact copy skipped, links with different and equal addresses, empty content, files and images.
- Browser check of an import against existing items with a throwaway local account.
- `npm run verify`.
