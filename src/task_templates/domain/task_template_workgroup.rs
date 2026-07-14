#[derive(Debug)]
pub struct TaskTemplateWorkgroup(String);

impl TaskTemplateWorkgroup {
    pub fn parse(s: String) -> Result<TaskTemplateWorkgroup, String> {
        if !s.is_empty() {
            Ok(Self(s))
        } else {
            Err(format!("{} is not a valid task template workgroup.", s))
        }
    }
}

impl AsRef<str> for TaskTemplateWorkgroup {
    fn as_ref(&self) -> &str {
        &self.0
    }
}
