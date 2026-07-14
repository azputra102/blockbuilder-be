#[derive(Debug)]
pub struct TaskTemplateDetail(String);

impl TaskTemplateDetail {
    pub fn parse(s: String) -> Result<TaskTemplateDetail, String> {
        if !s.is_empty() {
            Ok(Self(s))
        } else {
            Err(format!("{} is not a valid task template detail.", s))
        }
    }
}

impl AsRef<str> for TaskTemplateDetail {
    fn as_ref(&self) -> &str {
        &self.0
    }
}
