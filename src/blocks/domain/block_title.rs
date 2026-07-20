use unicode_segmentation::UnicodeSegmentation;

pub struct BlockTitle(String);

impl BlockTitle {
    pub fn parse(s: String) -> Result<BlockTitle, String> {
        let is_empty_or_whitespace = s.trim().is_empty();

        // Practical block labels (panel / longwall names). Was 10 — too tight for site names.
        let is_too_long = s.graphemes(true).count() > 64;

        let forbidden_characters = ['/', '"', '(', ')', '<', '>', '\\', '{', '}'];
        let contains_forbidden_characters = s.chars().any(|g| forbidden_characters.contains(&g));

        if is_empty_or_whitespace || is_too_long || contains_forbidden_characters {
            Err(format!("{} is not a valid block title.", s))
        } else {
            Ok(Self(s))
        }
    }
}

impl AsRef<str> for BlockTitle {
    fn as_ref(&self) -> &str {
        &self.0
    }
}
