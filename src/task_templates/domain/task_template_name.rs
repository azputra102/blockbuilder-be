use unicode_segmentation::UnicodeSegmentation;

#[derive(Debug)]
pub struct TaskTemplateName(String);

impl TaskTemplateName {
    pub fn parse(s: String) -> Result<TaskTemplateName, String> {
        let is_empty_or_whitespace = s.trim().is_empty();

        let is_too_long = s.graphemes(true).count() > 30;

        let forbidden_charactions = ['/', '"', '(', ')', '<', '>', '\\', '{', '}'];
        let contains_forbidden_characters = s.chars().any(|g| forbidden_charactions.contains(&g));

        if is_empty_or_whitespace || is_too_long || contains_forbidden_characters {
            Err(format!("{} is not a valid task template name.", s))
        } else {
            Ok(Self(s))
        }
    }
}

impl AsRef<str> for TaskTemplateName {
    fn as_ref(&self) -> &str {
        &self.0
    }
}

#[cfg(test)]
mod tests {
    use claims::{assert_err, assert_ok};

    use crate::task_templates::TaskTemplateName;

    #[test]
    fn a_30_grapheme_long_name_is_valid() {
        let name = "ё".repeat(30);
        assert_ok!(TaskTemplateName::parse(name));
    }

    #[test]
    fn a_name_longer_than_30_characters_is_rejected() {
        let name = "a".repeat(31);
        assert_err!(TaskTemplateName::parse(name));
    }

    #[test]
    fn whitespace_only_names_are_rejected() {
        let name = " ".to_string();
        assert_err!(TaskTemplateName::parse(name));
    }

    #[test]
    fn empty_string_is_rejected() {
        let name = "".to_string();
        assert_err!(TaskTemplateName::parse(name));
    }

    #[test]
    fn a_valid_name_is_parsed_successfully() {
        let name = "Build Cogs".to_string();
        assert_ok!(TaskTemplateName::parse(name));
    }
}
