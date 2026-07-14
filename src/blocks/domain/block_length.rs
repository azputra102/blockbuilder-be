pub struct BlockLength(i32);

impl BlockLength {
    pub fn parse(s: i32) -> Result<BlockLength, String> {
        if s.is_positive() {
            Ok(Self(s))
        } else {
            Err(format!("{} is not a valid block length.", s))
        }
    }
}

impl AsRef<i32> for BlockLength {
    fn as_ref(&self) -> &i32 {
        &self.0
    }
}
